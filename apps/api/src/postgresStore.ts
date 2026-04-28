import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import type { FieldDef } from "@app/shared";
import type { DataStore, RecordData } from "./store";
import { sanitize } from "./store";

export class PostgresStore implements DataStore {
  constructor(private readonly pool: Pool, private readonly userId: string) {}

  static async ensureSchema(pool: Pool): Promise<void> {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS records (
        id TEXT NOT NULL,
        model_name TEXT NOT NULL,
        user_id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (model_name, user_id, id)
      );
    `);
  }

  async list(model: string): Promise<RecordData[]> {
    const result = await this.pool.query(
      `SELECT data FROM records WHERE model_name = $1 AND user_id = $2 ORDER BY created_at DESC`,
      [model, this.userId],
    );
    return result.rows.map((row) => row.data as RecordData);
  }

  async get(model: string, id: string): Promise<RecordData | null> {
    const result = await this.pool.query(
      `SELECT data FROM records WHERE model_name = $1 AND user_id = $2 AND id = $3 LIMIT 1`,
      [model, this.userId, id],
    );
    return result.rows[0]?.data ?? null;
  }

  async create(model: string, payload: RecordData, fields: FieldDef[]): Promise<RecordData> {
    const id = payload.id ? String(payload.id) : randomUUID();
    const row: RecordData = {
      id,
      ...sanitize(payload, fields),
      createdAt: payload.createdAt ?? new Date().toISOString(),
    };

    await this.pool.query(
      `INSERT INTO records (id, model_name, user_id, data) VALUES ($1, $2, $3, $4::jsonb)`,
      [id, model, this.userId, JSON.stringify(row)],
    );

    return row;
  }

  async update(model: string, id: string, payload: RecordData, fields: FieldDef[]): Promise<RecordData | null> {
    const current = await this.get(model, id);
    if (!current) return null;

    const next = {
      ...current,
      ...sanitize(payload, fields),
      id,
      updatedAt: new Date().toISOString(),
    };

    await this.pool.query(
      `UPDATE records SET data = $1::jsonb, updated_at = NOW() WHERE model_name = $2 AND user_id = $3 AND id = $4`,
      [JSON.stringify(next), model, this.userId, id],
    );

    return next;
  }

  async delete(model: string, id: string): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM records WHERE model_name = $1 AND user_id = $2 AND id = $3`,
      [model, this.userId, id],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
