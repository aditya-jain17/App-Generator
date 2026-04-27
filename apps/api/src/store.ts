import type { AppConfig, FieldDef, ModelDef } from "@app/shared";

type RecordData = Record<string, unknown>;

interface ModelBucket {
  nextId: number;
  rows: Map<string, RecordData>;
}

export class InMemoryStore {
  private buckets = new Map<string, ModelBucket>();

  constructor(models: ModelDef[]) {
    for (const model of models) {
      this.buckets.set(model.name, { nextId: 1, rows: new Map() });
    }
  }

  list(model: string): RecordData[] {
    const bucket = this.getBucket(model);
    return Array.from(bucket.rows.values());
  }

  get(model: string, id: string): RecordData | null {
    const bucket = this.getBucket(model);
    return bucket.rows.get(id) ?? null;
  }

  create(model: string, payload: RecordData, fields: FieldDef[]): RecordData {
    const bucket = this.getBucket(model);
    const id = payload.id ? String(payload.id) : String(bucket.nextId++);

    const row: RecordData = {
      id,
      ...this.sanitize(payload, fields),
      createdAt: payload.createdAt ?? new Date().toISOString(),
    };

    bucket.rows.set(id, row);
    return row;
  }

  update(model: string, id: string, payload: RecordData, fields: FieldDef[]): RecordData | null {
    const bucket = this.getBucket(model);
    const existing = bucket.rows.get(id);
    if (!existing) return null;

    const next = {
      ...existing,
      ...this.sanitize(payload, fields),
      id,
      updatedAt: new Date().toISOString(),
    };

    bucket.rows.set(id, next);
    return next;
  }

  delete(model: string, id: string): boolean {
    return this.getBucket(model).rows.delete(id);
  }

  private sanitize(payload: RecordData, fields: FieldDef[]): RecordData {
    const allowed = new Set(fields.map((f) => f.name));
    return Object.fromEntries(Object.entries(payload).filter(([key]) => allowed.has(key)));
  }

  private getBucket(model: string): ModelBucket {
    const bucket = this.buckets.get(model);
    if (!bucket) {
      throw new Error(`Model '${model}' not registered in store`);
    }
    return bucket;
  }
}
