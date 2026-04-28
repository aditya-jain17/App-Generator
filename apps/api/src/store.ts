import type { FieldDef } from "@app/shared";

export type RecordData = Record<string, unknown>;

export interface DataStore {
  list(model: string): Promise<RecordData[]>;
  get(model: string, id: string): Promise<RecordData | null>;
  create(model: string, payload: RecordData, fields: FieldDef[]): Promise<RecordData>;
  update(model: string, id: string, payload: RecordData, fields: FieldDef[]): Promise<RecordData | null>;
  delete(model: string, id: string): Promise<boolean>;
}

function sanitize(payload: RecordData, fields: FieldDef[]): RecordData {
  const allowed = new Set(fields.map((f) => f.name));
  return Object.fromEntries(Object.entries(payload).filter(([key]) => allowed.has(key)));
}

interface ModelBucket {
  nextId: number;
  rows: Map<string, RecordData>;
}

export class InMemoryStore implements DataStore {
  private buckets = new Map<string, ModelBucket>();

  constructor(models: { name: string }[]) {
    for (const model of models) {
      this.buckets.set(model.name, { nextId: 1, rows: new Map() });
    }
  }

  async list(model: string): Promise<RecordData[]> {
    return Array.from(this.getBucket(model).rows.values());
  }

  async get(model: string, id: string): Promise<RecordData | null> {
    return this.getBucket(model).rows.get(id) ?? null;
  }

  async create(model: string, payload: RecordData, fields: FieldDef[]): Promise<RecordData> {
    const bucket = this.getBucket(model);
    const id = payload.id ? String(payload.id) : String(bucket.nextId++);

    const row: RecordData = {
      id,
      ...sanitize(payload, fields),
      createdAt: payload.createdAt ?? new Date().toISOString(),
    };

    bucket.rows.set(id, row);
    return row;
  }

  async update(model: string, id: string, payload: RecordData, fields: FieldDef[]): Promise<RecordData | null> {
    const bucket = this.getBucket(model);
    const existing = bucket.rows.get(id);
    if (!existing) return null;

    const next = {
      ...existing,
      ...sanitize(payload, fields),
      id,
      updatedAt: new Date().toISOString(),
    };

    bucket.rows.set(id, next);
    return next;
  }

  async delete(model: string, id: string): Promise<boolean> {
    return this.getBucket(model).rows.delete(id);
  }

  private getBucket(model: string): ModelBucket {
    const bucket = this.buckets.get(model);
    if (!bucket) {
      throw new Error(`Model '${model}' not registered in store`);
    }
    return bucket;
  }
}

export { sanitize };
