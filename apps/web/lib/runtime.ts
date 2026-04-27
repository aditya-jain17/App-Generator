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
  };
  pages: RuntimePageDef[];
  models: RuntimeModelDef[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export async function fetchRuntimeConfig(): Promise<RuntimeConfigPayload> {
  const res = await fetch(`${API_BASE_URL}/runtime/config`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to load runtime config (${res.status})`);
  }
  return (await res.json()) as RuntimeConfigPayload;
}

export async function fetchModelRows(model: string): Promise<Record<string, unknown>[]> {
  const endpoint = `/${model.toLowerCase()}s`;
  const res = await fetch(`${API_BASE_URL}${endpoint}`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to load model rows for ${model} (${res.status})`);
  }
  const payload = (await res.json()) as { data?: Record<string, unknown>[] };
  return payload.data ?? [];
}

export async function createModelRow(model: string, payload: Record<string, unknown>): Promise<void> {
  const endpoint = `/${model.toLowerCase()}s`;
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Failed to create row for ${model} (${res.status})`);
  }
}
