import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
};

export async function ensureAuthSchema(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function createUser(pool: Pool, email: string, password: string): Promise<UserRow> {
  const existing = await findUserByEmail(pool, email);
  if (existing) {
    throw new Error("Email already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = randomUUID();

  await pool.query(
    `INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3)`,
    [id, email.toLowerCase(), passwordHash],
  );

  return { id, email: email.toLowerCase(), password_hash: passwordHash };
}

export async function findUserByEmail(pool: Pool, email: string): Promise<UserRow | null> {
  const result = await pool.query<UserRow>(
    `SELECT id, email, password_hash FROM users WHERE email = $1 LIMIT 1`,
    [email.toLowerCase()],
  );

  return result.rows[0] ?? null;
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
