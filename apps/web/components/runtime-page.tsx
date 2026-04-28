"use client";

import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "./app-layout";
import {
  createModelRow,
  fetchModelRows,
  fetchRuntimeConfig,
  importCsv,
  loginUser,
  requestOtp,
  registerUser,
  verifyOtpLogin,
  type CsvImportResult,
  type RuntimeConfigPayload,
  type RuntimeComponent,
  type RuntimeModelDef,
} from "../lib/runtime";

type LoadState = "loading" | "ready" | "error";

type UiLabels = Record<string, string>;

const AUTH_TOKEN_KEY = "app_generator_token";
const AUTH_EMAIL_KEY = "app_generator_email";
const LOCALE_KEY = "app_generator_locale";

export function RuntimePage({ path }: { path: string }) {
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState<string>("");
  const [config, setConfig] = useState<RuntimeConfigPayload | null>(null);
  const [rowsByModel, setRowsByModel] = useState<Record<string, Record<string, unknown>[]>>({});
  const [token, setToken] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [locale, setLocale] = useState<string>("en");

  useEffect(() => {
    setToken(localStorage.getItem(AUTH_TOKEN_KEY) ?? "");
    setEmail(localStorage.getItem(AUTH_EMAIL_KEY) ?? "");
    setLocale(localStorage.getItem(LOCALE_KEY) ?? "en");
  }, []);

  useEffect(() => {
    async function load() {
      try {
        setState("loading");
        setError("");

        const runtime = await fetchRuntimeConfig();
        setConfig(runtime);

        const modelsUsed = new Set<string>();
        for (const page of runtime.pages) {
          for (const component of page.components) {
            const model = typeof component.props.model === "string" ? component.props.model : null;
            if (model) modelsUsed.add(model);
          }
        }

        const nextRows: Record<string, Record<string, unknown>[]> = {};
        await Promise.all(
          Array.from(modelsUsed).map(async (model) => {
            try {
              nextRows[model] = await fetchModelRows(model, token || undefined);
            } catch {
              nextRows[model] = [];
            }
          }),
        );

        setRowsByModel(nextRows);
        setState("ready");
      } catch (e) {
        setState("error");
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    }

    load();
  }, [token]);

  const page = useMemo(() => {
    if (!config) return null;
    return config.pages.find((p) => p.route === path) ?? null;
  }, [config, path]);

  const modelsByName = useMemo(() => {
    const map = new Map<string, RuntimeModelDef>();
    for (const model of config?.models ?? []) {
      map.set(model.name, model);
    }
    return map;
  }, [config]);

  const locales = config?.app.i18n?.supportedLocales ?? [config?.app.locale ?? "en"];
  const activeLocale = locale || config?.app.i18n?.defaultLocale || config?.app.locale || "en";
  const t = (key: string, fallback: string) =>
    config?.app.i18n?.messages?.[activeLocale]?.[key] ??
    config?.app.i18n?.messages?.[config?.app.i18n?.defaultLocale ?? ""]?.[key] ??
    fallback;

  const ui: UiLabels = {
    loading: t("loading", "Loading runtime config..."),
    runtimeError: t("runtimeError", "Runtime error"),
    pageNotFound: t("pageNotFound", "No page found for route"),
    csvTitle: t("csvImport", "CSV Import"),
    csvHint: t("csvHint", "Upload CSV with headers matching model fields (example: name,email,status)"),
    importButton: t("importCsv", "Import CSV"),
    importing: t("importing", "Importing..."),
    importSummary: t("importSummary", "Imported"),
    success: t("success", "Success"),
    failed: t("failed", "Failed"),
    loginRequired: t("loginRequired", "Login Required"),
    loginHelp: t("loginHelp", "Use register once, then login with same credentials."),
    pleaseWait: t("pleaseWait", "Please wait..."),
    login: t("login", "Login"),
    register: t("register", "Register"),
    switchTo: t("switchTo", "Switch to"),
    statCard: t("statCard", "StatCard"),
    dataTable: t("dataTable", "DataTable"),
    modelRequired: t("modelRequired", "needs a valid model."),
    noData: t("noData", "No data"),
    unknownComponent: t("unknownComponent", "Unknown component"),
    unknownComponentDesc: t("unknownComponentDesc", "This component type is not registered yet."),
    saved: t("saved", "Saved"),
    save: t("save", "Save"),
    saving: t("saving", "Saving..."),
    enter: t("enter", "Enter"),
    failedSave: t("failedSave", "Failed to save"),
    dashboard: t("dashboard", "Dashboard"),
    loggedIn: t("loggedIn", "Logged in"),
    logout: t("logout", "Logout"),
    guest: t("guest", "Guest"),
  };

  function onAuthSuccess(nextToken: string, nextEmail: string) {
    setToken(nextToken);
    setEmail(nextEmail);
    localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
    localStorage.setItem(AUTH_EMAIL_KEY, nextEmail);
  }

  function logout() {
    setToken("");
    setEmail("");
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_EMAIL_KEY);
  }

  if (state === "loading") {
    return (
      <AppLayout hideHeader hideFooter>
        <div className="card" style={{ textAlign: "center", padding: "32px" }}>
          <div className="loading-spinner" style={{ margin: "0 auto 12px" }}></div>
          {ui.loading}
        </div>
      </AppLayout>
    );
  }

  if (state === "error") {
    return (
      <AppLayout hideHeader hideFooter>
        <div className="alert error">
          {ui.runtimeError}: {error}
        </div>
      </AppLayout>
    );
  }

  if (!page) {
    return (
      <AppLayout hideHeader hideFooter>
        <div className="alert error">
          {ui.pageNotFound}: {path}
        </div>
      </AppLayout>
    );
  }

  const requiresAuth = page.auth;

  if (requiresAuth && !token) {
    return (
      <div className="auth-screen">
        <div className="auth-topbar">
          <div className="auth-brand">{config?.app.name ?? "AppGen"}</div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <select
              value={activeLocale}
              onChange={(e) => {
                setLocale(e.target.value);
                localStorage.setItem(LOCALE_KEY, e.target.value);
              }}
            >
              {locales.map((code) => <option key={code} value={code}>{code.toUpperCase()}</option>)}
            </select>
          </div>
        </div>
        <div className="auth-shell">
          <AuthPanel onAuthSuccess={onAuthSuccess} ui={ui} />
        </div>
        <footer className="auth-footer">
          <span>🔒 SSL encrypted</span>
          <span>✓ System ready</span>
          <span>📋 ISO 27001</span>
        </footer>
      </div>
    );
  }

  return (
    <AppLayout
      email={email}
      locale={activeLocale}
      locales={locales}
      onLogout={logout}
      onLocaleChange={(newLocale) => {
        setLocale(newLocale);
        localStorage.setItem(LOCALE_KEY, newLocale);
      }}
      t={t}
      appName={config?.app.name || "AppGen"}
    >
      <div style={{ display: "grid", gap: 24 }}>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
            <div>
              <h1 style={{ margin: "0 0 8px 0", fontSize: 32 }}>{config?.app.name}</h1>
              <p style={{ margin: 0, color: "#617390" }}>{config?.app.description || ui.dashboard}</p>
            </div>
            <div style={{ fontSize: 32 }}>📊</div>
          </div>
        </div>

        <div className="card">
          <CsvImportPanel
            ui={ui}
            models={config?.models ?? []}
            token={token}
            onImported={async (modelName) => {
              const updated = await fetchModelRows(modelName, token || undefined);
              setRowsByModel((prev) => ({ ...prev, [modelName]: updated }));
            }}
          />
        </div>

        <div className="grid cols-2">
          {page.components.map((component, idx) => {
            const key = `${page.route}:${component.type}:${idx}`;
            return (
              <div className="card" key={key}>
                <ComponentRenderer
                  component={component}
                  rowsByModel={rowsByModel}
                  model={resolveModel(component, modelsByName)}
                  token={token}
                  ui={ui}
                  onDataChange={async (modelName) => {
                    const updated = await fetchModelRows(modelName, token || undefined);
                    setRowsByModel((prev) => ({ ...prev, [modelName]: updated }));
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}

function CsvImportPanel({
  ui,
  models,
  token,
  onImported,
}: {
  ui: UiLabels;
  models: RuntimeModelDef[];
  token: string;
  onImported: (modelName: string) => Promise<void>;
}) {
  const [modelName, setModelName] = useState(models[0]?.name ?? "");
  const [csvText, setCsvText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [report, setReport] = useState<CsvImportResult | null>(null);

  useEffect(() => {
    if (!modelName && models[0]?.name) {
      setModelName(models[0].name);
    }
  }, [modelName, models]);

  async function onFileSelect(file: File | null) {
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  }

  async function runImport() {
    if (!modelName) return;
    setBusy(true);
    setMessage("");
    setReport(null);

    try {
      const result = await importCsv(modelName, csvText, token || undefined);
      setReport(result);
      setMessage(`${ui.importSummary} ${result.successCount}/${result.totalRows} rows`);
      await onImported(modelName);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "CSV import failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid" style={{ gap: 10 }}>
      <h3 style={{ margin: 0 }}>{ui.csvTitle}</h3>
      <small>{ui.csvHint}</small>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <select value={modelName} onChange={(e) => setModelName(e.target.value)}>
          {models.map((model) => <option key={model.name} value={model.name}>{model.name}</option>)}
        </select>
        <input type="file" accept=".csv,text/csv" onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)} />
      </div>

      <textarea
        value={csvText}
        onChange={(e) => setCsvText(e.target.value)}
        placeholder={"name,email,status\nAmit,amit@example.com,lead"}
        style={{ minHeight: 120, padding: 10, border: "1px solid #ccd8fb", borderRadius: 8 }}
      />

      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" disabled={busy || !csvText.trim() || !modelName} onClick={runImport}>
          {busy ? ui.importing : ui.importButton}
        </button>
      </div>

      {message ? <small>{message}</small> : null}
      {report ? (
        <small>
          {ui.success}: {report.successCount} | {ui.failed}: {report.failureCount}
        </small>
      ) : null}
    </div>
  );
}

function AuthPanel({ onAuthSuccess, ui }: { onAuthSuccess: (token: string, email: string) => void; ui: UiLabels }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [mode, setMode] = useState<"login" | "register" | "otp">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      if (mode === "otp") {
        const result = await verifyOtpLogin(email, otp);
        onAuthSuccess(result.token, result.user.email);
        setMessage(ui.success);
        return;
      }

      const result = mode === "register"
        ? await registerUser(email, password)
        : await loginUser(email, password);

      onAuthSuccess(result.token, result.user.email);
      setMessage(ui.success);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Auth failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestOtp() {
    setBusy(true);
    setMessage("");
    try {
      const result = await requestOtp(email);
      const devOtp = result.devOtp ? ` OTP: ${result.devOtp}` : "";
      setMessage(`OTP sent.${devOtp}`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed to request OTP");
    } finally {
      setBusy(false);
    }
  }

  const submitLabel = mode === "login" ? ui.login : mode === "register" ? ui.register : "Verify OTP";

  return (
    <div className="grid" style={{ gap: 14 }}>
      <h2>Welcome back</h2>
      <p>{ui.loginHelp}</p>

      <div className="tabs">
        <button type="button" className={`tab-btn ${mode === "login" ? "active" : ""}`} onClick={() => setMode("login")}>
          {ui.login}
        </button>
        <button type="button" className={`tab-btn ${mode === "register" ? "active" : ""}`} onClick={() => setMode("register")}>
          {ui.register}
        </button>
        <button type="button" className={`tab-btn ${mode === "otp" ? "active" : ""}`} onClick={() => setMode("otp")}>
          OTP Login
        </button>
      </div>

      <div>
        <div className="auth-label">EMAIL ADDRESS</div>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="dev@appgen.io" />
      </div>
      {mode === "otp" ? (
        <div>
          <div className="auth-label">OTP CODE</div>
          <div className="auth-otp-row">
            <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter OTP" />
            <button type="button" className="btn-secondary" disabled={busy || !email} onClick={handleRequestOtp}>
              Request OTP
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="auth-label">PASSWORD</div>
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="••••••••" />
        </div>
      )}

      <div className="auth-actions">
        <button type="button" className="auth-primary" disabled={busy} onClick={submit}>
          {busy ? ui.pleaseWait : submitLabel}
        </button>
      </div>

      {message ? <small className="auth-message">{message}</small> : null}
    </div>
  );
}

function resolveModel(
  component: RuntimeComponent,
  modelsByName: Map<string, RuntimeModelDef>,
): RuntimeModelDef | null {
  const modelName = typeof component.props.model === "string" ? component.props.model : null;
  if (!modelName) return null;
  return modelsByName.get(modelName) ?? null;
}

function ComponentRenderer({
  component,
  rowsByModel,
  model,
  token,
  ui,
  onDataChange,
}: {
  component: RuntimeComponent;
  rowsByModel: Record<string, Record<string, unknown>[]>;
  model: RuntimeModelDef | null;
  token: string;
  ui: UiLabels;
  onDataChange: (modelName: string) => Promise<void>;
}) {
  if (component.type === "StatCard") {
    const modelName = typeof component.props.model === "string" ? component.props.model : "";
    const label = typeof component.props.label === "string" ? component.props.label : "Stat";
    const rows = rowsByModel[modelName] ?? [];
    return (
      <div>
        <span className="badge">{ui.statCard}</span>
        <h3>{label}</h3>
        <p style={{ fontSize: 32, margin: 0 }}>{rows.length}</p>
      </div>
    );
  }

  if (component.type === "DataTable") {
    if (!model) return <p>{ui.dataTable} {ui.modelRequired}</p>;
    const rows = rowsByModel[model.name] ?? [];
    const columns = Array.isArray(component.props.columns)
      ? (component.props.columns.filter((x): x is string => typeof x === "string"))
      : model.fields.map((f) => f.name).slice(0, 5);

    return (
      <div>
        <span className="badge">{ui.dataTable}</span>
        <h3>{model.name}</h3>
        <table className="table">
          <thead>
            <tr>{columns.map((col) => <th key={col}>{col}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>{ui.noData}</td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={idx}>{columns.map((col) => <td key={col}>{String(row[col] ?? "-")}</td>)}</tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (component.type === "Form") {
    if (!model) return <p>Form {ui.modelRequired}</p>;
    const allowedFields = Array.isArray(component.props.fields)
      ? component.props.fields.filter((f): f is string => typeof f === "string")
      : model.fields.map((f) => f.name);
    return <DynamicForm model={model} fields={allowedFields} token={token} ui={ui} onDataChange={onDataChange} />;
  }

  return (
    <div>
      <span className="badge">Fallback</span>
      <h3>{ui.unknownComponent}: {component.type}</h3>
      <p>{ui.unknownComponentDesc}</p>
    </div>
  );
}

function DynamicForm({
  model,
  fields,
  token,
  ui,
  onDataChange,
}: {
  model: RuntimeModelDef;
  fields: string[];
  token: string;
  ui: UiLabels;
  onDataChange: (modelName: string) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const activeFields = model.fields.filter((f) => fields.includes(f.name) && !f.name.endsWith("At") && !f.name.startsWith("id"));

  async function submit() {
    setSubmitting(true);
    setMessage("");
    try {
      await createModelRow(model.name, values, token || undefined);
      setValues({});
      setMessage(ui.saved);
      await onDataChange(model.name);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : ui.failedSave);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid">
      <span className="badge">Form</span>
      <h3>{model.name}</h3>
      {activeFields.map((field) => (
        <label key={field.name} className="grid" style={{ gap: 6 }}>
          <span>{field.name}</span>
          <input
            value={values[field.name] ?? ""}
            onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
            placeholder={`${ui.enter} ${field.name}`}
          />
        </label>
      ))}

      <button type="button" disabled={submitting} onClick={submit}>
        {submitting ? ui.saving : ui.save}
      </button>

      {message ? <small>{message}</small> : null}
    </div>
  );
}
