// configParser.ts
// Reads raw JSON config (possibly incomplete/invalid), normalizes it,
// fills in safe defaults, and returns a validated AppConfig or throws
// structured errors. This is the single source of truth for the whole system.

// ─── Types ────────────────────────────────────────────────────────────────────

export type FieldType =
  | "uuid" | "string" | "email" | "text" | "number"
  | "boolean" | "enum" | "timestamp" | "date" | "json";

export interface FieldDef {
  name: string;
  type: FieldType;
  label: string;
  required: boolean;
  unique: boolean;
  primary: boolean;
  auto: boolean;
  default?: unknown;
  options?: string[];       // for enum
  relation?: string;        // model name this FK points to
}

export interface ModelDef {
  name: string;
  fields: FieldDef[];
}

export interface ComponentDef {
  type: string;
  props: Record<string, unknown>;
}

export interface PageDef {
  route: string;
  title: string;
  layout: "default" | "dashboard" | "form" | "blank";
  components: ComponentDef[];
  auth: boolean;
}

export interface ApiDef {
  endpoint: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  model?: string;
  action: "list" | "get" | "create" | "update" | "delete" | "custom";
  auth: boolean;
}

export interface AuthConfig {
  enabled: boolean;
  type: "email" | "oauth" | "both";
  allowRegistration: boolean;
  jwtSecret?: string;
  jwtExpiresIn: string;
}

export interface I18nConfig {
  defaultLocale: string;
  supportedLocales: string[];
  messages: Record<string, Record<string, string>>;
}

export interface AppConfig {
  app: {
    name: string;
    description: string;
    locale: string;
    auth: AuthConfig;
    i18n?: I18nConfig;
  };
  models: ModelDef[];
  pages: PageDef[];
  apis: ApiDef[];
}

// ─── Validation errors ────────────────────────────────────────────────────────

export interface ConfigError {
  path: string;
  message: string;
  severity: "error" | "warning";
}

export interface ParseResult {
  config: AppConfig;
  errors: ConfigError[];
  warnings: ConfigError[];
  isValid: boolean;
}

// ─── Known component types (extend this to add new UI components) ─────────────

export const KNOWN_COMPONENTS = new Set([
  "Form", "DataTable", "StatCard", "Chart",
  "TextInput", "Select", "Button", "Modal",
  "Kanban", "Calendar", "RichText", "FileUpload",
]);

// ─── Known field types ────────────────────────────────────────────────────────

const VALID_FIELD_TYPES = new Set<FieldType>([
  "uuid", "string", "email", "text", "number",
  "boolean", "enum", "timestamp", "date", "json",
]);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function warn(errors: ConfigError[], path: string, message: string) {
  errors.push({ path, message, severity: "warning" });
}

function error(errors: ConfigError[], path: string, message: string) {
  errors.push({ path, message, severity: "error" });
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
}

// ─── Field parser ─────────────────────────────────────────────────────────────

function parseField(raw: unknown, modelName: string, idx: number, errors: ConfigError[]): FieldDef | null {
  const path = `models.${modelName}.fields[${idx}]`;

  if (!raw || typeof raw !== "object") {
    error(errors, path, "Field must be an object — skipped");
    return null;
  }

  const f = raw as Record<string, unknown>;

  if (!f.name || typeof f.name !== "string") {
    error(errors, path, "Field missing 'name' — skipped");
    return null;
  }

  const name = slugify(f.name as string) || `field_${idx}`;

  let type: FieldType = "string";
  if (f.type) {
    if (VALID_FIELD_TYPES.has(f.type as FieldType)) {
      type = f.type as FieldType;
    } else {
      warn(errors, `${path}.type`, `Unknown type '${f.type}' — defaulting to 'string'`);
    }
  }

  // enum requires options array
  if (type === "enum" && (!Array.isArray(f.options) || f.options.length === 0)) {
    warn(errors, `${path}.options`, `Enum field '${name}' has no options — treating as string`);
    type = "string";
  }

  return {
    name,
    type,
    label: (f.label as string) || name.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
    required: Boolean(f.required ?? false),
    unique: Boolean(f.unique ?? false),
    primary: Boolean(f.primary ?? false),
    auto: Boolean(f.auto ?? false),
    default: f.default,
    options: type === "enum" ? (f.options as string[]) : undefined,
    relation: typeof f.relation === "string" ? f.relation : undefined,
  };
}

// ─── Model parser ─────────────────────────────────────────────────────────────

function parseModels(raw: unknown, errors: ConfigError[]): ModelDef[] {
  if (!Array.isArray(raw)) {
    warn(errors, "models", "No models array found — app will have no data models");
    return [];
  }

  const models: ModelDef[] = [];
  const modelNames = new Set<string>();

  for (let i = 0; i < raw.length; i++) {
    const m = raw[i] as Record<string, unknown>;
    const path = `models[${i}]`;

    if (!m.name || typeof m.name !== "string") {
      error(errors, path, "Model missing 'name' — skipped");
      continue;
    }

    const name = m.name as string;

    if (modelNames.has(name)) {
      error(errors, path, `Duplicate model name '${name}' — skipped`);
      continue;
    }
    modelNames.add(name);

    const rawFields = Array.isArray(m.fields) ? m.fields : [];
    if (rawFields.length === 0) {
      warn(errors, `${path}.fields`, `Model '${name}' has no fields`);
    }

    const fields = rawFields
      .map((f: unknown, idx: number) => parseField(f, name, idx, errors))
      .filter((f): f is FieldDef => f !== null);

    // Auto-add 'id' primary key if missing
    const hasPrimary = fields.some(f => f.primary);
    if (!hasPrimary) {
      warn(errors, `${path}.fields`, `Model '${name}' has no primary key — auto-adding 'id' (uuid)`);
      fields.unshift({ name: "id", type: "uuid", label: "ID", required: true, unique: true, primary: true, auto: true });
    }

    // Auto-add timestamps if missing
    const hasCreatedAt = fields.some(f => f.name === "createdAt");
    if (!hasCreatedAt) {
      fields.push({ name: "createdAt", type: "timestamp", label: "Created At", required: false, unique: false, primary: false, auto: true });
    }

    models.push({ name, fields });
  }

  return models;
}

// ─── Component parser ─────────────────────────────────────────────────────────

function parseComponent(raw: unknown, pageRoute: string, idx: number, errors: ConfigError[]): ComponentDef {
  const path = `pages.${pageRoute}.components[${idx}]`;
  const c = (raw && typeof raw === "object") ? raw as Record<string, unknown> : {};

  const type = typeof c.type === "string" ? c.type : "Unknown";

  if (!KNOWN_COMPONENTS.has(type)) {
    warn(errors, `${path}.type`, `Unknown component type '${type}' — will render a fallback placeholder`);
  }

  return {
    type,
    props: (c.props && typeof c.props === "object" && !Array.isArray(c.props))
      ? c.props as Record<string, unknown>
      : {},
  };
}

// ─── Pages parser ─────────────────────────────────────────────────────────────

function parsePages(raw: unknown, errors: ConfigError[]): PageDef[] {
  if (!Array.isArray(raw)) {
    warn(errors, "pages", "No pages array — app will have no UI pages");
    return [];
  }

  const pages: PageDef[] = [];
  const routes = new Set<string>();

  for (let i = 0; i < raw.length; i++) {
    const p = raw[i] as Record<string, unknown>;
    const path = `pages[${i}]`;

    const route = typeof p.route === "string" ? p.route : `/${i}`;
    if (routes.has(route)) {
      warn(errors, path, `Duplicate route '${route}' — skipped`);
      continue;
    }
    routes.add(route);

    const validLayouts = ["default", "dashboard", "form", "blank"];
    const layout = validLayouts.includes(p.layout as string) ? (p.layout as PageDef["layout"]) : "default";

    const rawComponents = Array.isArray(p.components) ? p.components : [];

    pages.push({
      route,
      title: typeof p.title === "string" ? p.title : route,
      layout,
      auth: Boolean(p.auth ?? true),
      components: rawComponents.map((c: unknown, idx: number) => parseComponent(c, route, idx, errors)),
    });
  }

  return pages;
}

// ─── APIs parser ──────────────────────────────────────────────────────────────

function parseApis(raw: unknown, models: ModelDef[], errors: ConfigError[]): ApiDef[] {
  if (!Array.isArray(raw)) {
    warn(errors, "apis", "No apis array — will auto-generate CRUD from models");
    return autoGenerateApis(models);
  }

  const modelNames = new Set(models.map(m => m.name));
  const apis: ApiDef[] = [];

  for (let i = 0; i < raw.length; i++) {
    const a = raw[i] as Record<string, unknown>;
    const path = `apis[${i}]`;

    if (!a.endpoint) {
      error(errors, path, "API missing 'endpoint' — skipped");
      continue;
    }

    const validMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];
    const method = validMethods.includes((a.method as string)?.toUpperCase())
      ? (a.method as string).toUpperCase() as ApiDef["method"]
      : "GET";

    if (a.method && !validMethods.includes((a.method as string).toUpperCase())) {
      warn(errors, `${path}.method`, `Invalid method '${a.method}' — defaulting to GET`);
    }

    if (a.model && !modelNames.has(a.model as string)) {
      warn(errors, `${path}.model`, `API references unknown model '${a.model}'`);
    }

    const validActions = ["list", "get", "create", "update", "delete", "custom"];
    const action = validActions.includes(a.action as string) ? a.action as ApiDef["action"] : "custom";

    apis.push({
      endpoint: a.endpoint as string,
      method,
      model: a.model as string | undefined,
      action,
      auth: Boolean(a.auth ?? true),
    });
  }

  return apis;
}

// Auto-generate standard CRUD endpoints from models
function autoGenerateApis(models: ModelDef[]): ApiDef[] {
  const apis: ApiDef[] = [];
  for (const model of models) {
    const base = `/${model.name.toLowerCase()}s`;
    apis.push(
      { endpoint: base, method: "GET", model: model.name, action: "list", auth: true },
      { endpoint: base, method: "POST", model: model.name, action: "create", auth: true },
      { endpoint: `${base}/:id`, method: "GET", model: model.name, action: "get", auth: true },
      { endpoint: `${base}/:id`, method: "PUT", model: model.name, action: "update", auth: true },
      { endpoint: `${base}/:id`, method: "DELETE", model: model.name, action: "delete", auth: true },
    );
  }
  return apis;
}

// ─── Auth parser ──────────────────────────────────────────────────────────────

function parseAuth(raw: unknown, errors: ConfigError[]): AuthConfig {
  if (!raw || typeof raw !== "object") {
    warn(errors, "app.auth", "No auth config — using defaults (email/password enabled)");
    return { enabled: true, type: "email", allowRegistration: true, jwtExpiresIn: "7d" };
  }

  const a = raw as Record<string, unknown>;
  const validTypes = ["email", "oauth", "both"];
  const type = validTypes.includes(a.type as string) ? a.type as AuthConfig["type"] : "email";

  return {
    enabled: Boolean(a.enabled ?? true),
    type,
    allowRegistration: Boolean(a.allowRegistration ?? true),
    jwtExpiresIn: typeof a.jwtExpiresIn === "string" ? a.jwtExpiresIn : "7d",
  };
}

function parseI18n(raw: unknown, fallbackLocale: string): I18nConfig | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;

  const i18n = raw as Record<string, unknown>;
  const defaultLocale = typeof i18n.defaultLocale === "string" ? i18n.defaultLocale : fallbackLocale;
  const supportedLocales = Array.isArray(i18n.supportedLocales)
    ? i18n.supportedLocales.filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    : [defaultLocale];

  const rawMessages = (i18n.messages && typeof i18n.messages === "object" && !Array.isArray(i18n.messages))
    ? i18n.messages as Record<string, unknown>
    : {};

  const messages: Record<string, Record<string, string>> = {};
  for (const [locale, value] of Object.entries(rawMessages)) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const record = value as Record<string, unknown>;
    messages[locale] = Object.fromEntries(
      Object.entries(record).filter(([, text]) => typeof text === "string"),
    ) as Record<string, string>;
  }

  return {
    defaultLocale,
    supportedLocales: supportedLocales.length > 0 ? supportedLocales : [defaultLocale],
    messages,
  };
}

// ─── Main parser ──────────────────────────────────────────────────────────────

export function parseConfig(raw: unknown): ParseResult {
  const allErrors: ConfigError[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      config: buildEmptyConfig(),
      errors: [{ path: "root", message: "Config must be a JSON object", severity: "error" }],
      warnings: [],
      isValid: false,
    };
  }

  const input = raw as Record<string, unknown>;
  const appMeta = (input.app && typeof input.app === "object") ? input.app as Record<string, unknown> : {};

  const models = parseModels(input.models, allErrors);
  const pages = parsePages(input.pages, allErrors);
  const apis = parseApis(input.apis, models, allErrors);

  const config: AppConfig = {
    app: {
      name: typeof appMeta.name === "string" ? appMeta.name : "My App",
      description: typeof appMeta.description === "string" ? appMeta.description : "",
      locale: typeof appMeta.locale === "string" ? appMeta.locale : "en",
      auth: parseAuth(appMeta.auth, allErrors),
      i18n: parseI18n(appMeta.i18n, typeof appMeta.locale === "string" ? appMeta.locale : "en"),
    },
    models,
    pages,
    apis,
  };

  const errors = allErrors.filter(e => e.severity === "error");
  const warnings = allErrors.filter(e => e.severity === "warning");

  return {
    config,
    errors,
    warnings,
    isValid: errors.length === 0,
  };
}

// Parse directly from a JSON string (safe — never throws)
export function parseConfigFromString(jsonString: string): ParseResult {
  try {
    const raw = JSON.parse(jsonString);
    return parseConfig(raw);
  } catch (e) {
    return {
      config: buildEmptyConfig(),
      errors: [{ path: "root", message: `Invalid JSON: ${(e as Error).message}`, severity: "error" }],
      warnings: [],
      isValid: false,
    };
  }
}

function buildEmptyConfig(): AppConfig {
  return {
    app: { name: "My App", description: "", locale: "en", auth: { enabled: true, type: "email", allowRegistration: true, jwtExpiresIn: "7d" } },
    models: [],
    pages: [],
    apis: [],
  };
}

// ─── Usage example ────────────────────────────────────────────────────────────
//
// import { parseConfigFromString } from './configParser';
// import fs from 'fs';
//
// const raw = fs.readFileSync('config.json', 'utf-8');
// const { config, errors, warnings, isValid } = parseConfigFromString(raw);
//
// if (!isValid) {
//   console.error('Config errors:', errors);
//   process.exit(1);
// }
// warnings.forEach(w => console.warn(`[WARN] ${w.path}: ${w.message}`));
//
// // config is now a clean, validated AppConfig — use throughout the app
