export type RuntimeComponent = {
  type: string;
  props: Record<string, unknown>;
};

export type RuntimePageDef = {
  route: string;
  title: string;
  layout: "default" | "dashboard" | "form" | "blank";
  components: RuntimeComponent[];
  auth: boolean;
};

export type RuntimeFieldDef = {
  name: string;
  type: string;
  required: boolean;
  options?: string[];
};

export type RuntimeModelDef = {
  name: string;
  fields: RuntimeFieldDef[];
};

export type RuntimeConfigPayload = {
  app: {
    name: string;
    description: string;
    locale: string;
    i18n?: {
      defaultLocale: string;
      supportedLocales: string[];
      messages: Record<string, Record<string, string>>;
    };
  };
  pages: RuntimePageDef[];
  models: RuntimeModelDef[];
};

export type AuthResult = {
  token: string;
  user: {
    id: string;
    email: string;
  };
};

export type CsvImportResult = {
  totalRows: number;
  successCount: number;
  failureCount: number;
  rows: Array<{
    rowNumber: number;
    success: boolean;
    id?: string;
    errors?: string[];
  }>;
};

export type OtpRequestResult = {
  success: boolean;
  expiresInSeconds: number;
  devOtp?: string;
  message?: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function withAuthHeaders(token?: string, contentTypeJson = false): HeadersInit {
  const headers: Record<string, string> = {};
  if (contentTypeJson) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function registerUser(email: string, password: string): Promise<AuthResult> {
  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: withAuthHeaders(undefined, true),
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `Register failed (${res.status})`);
  }

  return (await res.json()) as AuthResult;
}

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: withAuthHeaders(undefined, true),
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `Login failed (${res.status})`);
  }

  return (await res.json()) as AuthResult;
}

export async function requestOtp(email: string): Promise<OtpRequestResult> {
  const res = await fetch(`${API_BASE_URL}/auth/request-otp`, {
    method: "POST",
    headers: withAuthHeaders(undefined, true),
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `OTP request failed (${res.status})`);
  }

  return (await res.json()) as OtpRequestResult;
}

export async function verifyOtpLogin(email: string, otp: string): Promise<AuthResult> {
  const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
    method: "POST",
    headers: withAuthHeaders(undefined, true),
    body: JSON.stringify({ email, otp }),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `OTP verify failed (${res.status})`);
  }

  return (await res.json()) as AuthResult;
}

export async function fetchRuntimeConfig(): Promise<RuntimeConfigPayload> {
  const res = await fetch(`${API_BASE_URL}/runtime/config`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to load runtime config (${res.status})`);
  }
  return (await res.json()) as RuntimeConfigPayload;
}

export async function fetchModelRows(model: string, token?: string): Promise<Record<string, unknown>[]> {
  const endpoint = `/${model.toLowerCase()}s`;
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    cache: "no-store",
    headers: withAuthHeaders(token),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `Failed to load model rows for ${model} (${res.status})`);
  }

  const payload = (await res.json()) as { data?: Record<string, unknown>[] };
  return payload.data ?? [];
}

export async function createModelRow(model: string, payload: Record<string, unknown>, token?: string): Promise<void> {
  const endpoint = `/${model.toLowerCase()}s`;
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: withAuthHeaders(token, true),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const payloadJson = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payloadJson.error ?? `Failed to create row for ${model} (${res.status})`);
  }
}

export async function importCsv(model: string, csvText: string, token?: string): Promise<CsvImportResult> {
  const res = await fetch(`${API_BASE_URL}/import/${encodeURIComponent(model)}`, {
    method: "POST",
    headers: withAuthHeaders(token, true),
    body: JSON.stringify({ csvText }),
  });

  if (!res.ok) {
    const payloadJson = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payloadJson.error ?? `Failed to import CSV for ${model} (${res.status})`);
  }

  const payload = (await res.json()) as { data: CsvImportResult };
  return payload.data;
}
