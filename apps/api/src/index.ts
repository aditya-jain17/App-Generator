import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { loadConfig, readRawConfig, validateConfigString, writeRawConfig } from "./config";
import { InMemoryStore, type DataStore } from "./store";
import { getPool } from "./db";
import { PostgresStore } from "./postgresStore";
import { createUser, ensureAuthSchema, findUserByEmail, verifyPassword } from "./users";
import { signAuthToken } from "./auth";
import { requireAuth } from "./authMiddleware";
import { importCsvToModel } from "./csvImport";
import { requestOtp, verifyOtp } from "./otp";

dotenv.config();

type StoreResolver = (userId: string) => DataStore;

async function buildStoreResolver(configModels: { name: string }[]): Promise<StoreResolver> {
  if (!process.env.DATABASE_URL) {
    console.warn("[STORE] DATABASE_URL missing. Falling back to InMemoryStore.");
    const memoryStore = new InMemoryStore(configModels);
    return () => memoryStore;
  }

  const pool = getPool();
  await PostgresStore.ensureSchema(pool);
  await ensureAuthSchema(pool);
  console.log("[STORE] Using PostgresStore");

  return (userId: string) => new PostgresStore(pool, userId);
}

async function bootstrap() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const config = loadConfig();
  const resolveStore = await buildStoreResolver(config.models);
  const modelMap = new Map(config.models.map((m) => [m.name, m]));

  app.post("/auth/register", async (req, res) => {
    try {
      const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
      const password = typeof req.body?.password === "string" ? req.body.password : "";

      if (!process.env.DATABASE_URL) {
        return res.status(400).json({ error: "Auth requires DATABASE_URL" });
      }
      if (!email || !password || password.length < 6) {
        return res.status(400).json({ error: "Valid email and password (min 6 chars) are required" });
      }

      const user = await createUser(getPool(), email, password);
      const token = signAuthToken({ sub: user.id, email: user.email });
      return res.status(201).json({ token, user: { id: user.id, email: user.email } });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Registration failed";
      return res.status(400).json({ error: message });
    }
  });

  app.post("/auth/login", async (req, res) => {
    try {
      const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
      const password = typeof req.body?.password === "string" ? req.body.password : "";

      if (!process.env.DATABASE_URL) {
        return res.status(400).json({ error: "Auth requires DATABASE_URL" });
      }

      const user = await findUserByEmail(getPool(), email);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const ok = await verifyPassword(password, user.password_hash);
      if (!ok) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const token = signAuthToken({ sub: user.id, email: user.email });
      return res.json({ token, user: { id: user.id, email: user.email } });
    } catch {
      return res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/auth/request-otp", async (req, res) => {
    try {
      const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
      if (!process.env.DATABASE_URL) {
        return res.status(400).json({ error: "Auth requires DATABASE_URL" });
      }
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      const user = await findUserByEmail(getPool(), email);
      if (!user) {
        return res.status(404).json({ error: "User not found. Register first." });
      }

      const { code, expiresInSeconds } = requestOtp(user.email);
      return res.json({
        success: true,
        expiresInSeconds,
        devOtp: code,
        message: "OTP generated (dev mode: check devOtp in response)",
      });
    } catch {
      return res.status(500).json({ error: "Failed to request OTP" });
    }
  });

  app.post("/auth/verify-otp", async (req, res) => {
    try {
      const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
      const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";
      if (!process.env.DATABASE_URL) {
        return res.status(400).json({ error: "Auth requires DATABASE_URL" });
      }
      if (!email || !otp) {
        return res.status(400).json({ error: "Email and otp are required" });
      }

      const user = await findUserByEmail(getPool(), email);
      if (!user) {
        return res.status(404).json({ error: "User not found. Register first." });
      }

      const ok = verifyOtp(user.email, otp);
      if (!ok) {
        return res.status(401).json({ error: "Invalid or expired OTP" });
      }

      const token = signAuthToken({ sub: user.id, email: user.email });
      return res.json({ token, user: { id: user.id, email: user.email } });
    } catch {
      return res.status(500).json({ error: "Failed to verify OTP" });
    }
  });

  app.post("/import/:model", requireAuth, async (req, res) => {
    try {
      const modelName = String(req.params.model ?? "");
      const model = modelMap.get(modelName);
      if (!model) {
        return res.status(404).json({ error: `Unknown model '${modelName}'` });
      }

      const csvText = typeof req.body?.csvText === "string" ? req.body.csvText : "";
      if (!csvText.trim()) {
        return res.status(400).json({ error: "csvText is required" });
      }

      const userId = req.user?.id ?? "demo-user-1";
      const store = resolveStore(userId);
      const report = await importCsvToModel({
        csvText,
        fields: model.fields,
        store,
        modelName: model.name,
      });

      return res.json({ data: report });
    } catch (error) {
      return res.status(400).json({ error: error instanceof Error ? error.message : "CSV import failed" });
    }
  });

  app.get("/studio/config", (_req, res) => {
    try {
      const raw = readRawConfig();
      return res.json({ data: { raw } });
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : "Failed to load config" });
    }
  });

  app.put("/studio/config", async (req, res) => {
    try {
      const raw = typeof req.body?.raw === "string" ? req.body.raw : "";
      if (!raw.trim()) {
        return res.status(400).json({ error: "raw config string is required" });
      }

      const parsed = validateConfigString(raw);
      if (!parsed.isValid) {
        return res.status(400).json({
          error: "Config validation failed",
          details: parsed.errors,
          warnings: parsed.warnings,
        });
      }

      writeRawConfig(raw);
      return res.json({
        data: {
          saved: true,
          warnings: parsed.warnings,
          message: "Config saved. Restart API server to apply route-level changes.",
        },
      });
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : "Failed to save config" });
    }
  });

  for (const apiDef of config.apis) {
    const method = apiDef.method.toLowerCase() as "get" | "post" | "put" | "patch" | "delete";
    const endpoint = apiDef.endpoint;

    const handlers = [];
    if (apiDef.auth) {
      handlers.push(requireAuth);
    }

    handlers.push(async (req: express.Request, res: express.Response) => {
      try {
        const modelName = apiDef.model;
        const model = modelName ? modelMap.get(modelName) : undefined;

        if (!modelName || !model) {
          return res.status(400).json({ error: "Model missing or unknown for endpoint", endpoint });
        }

        const userId = req.user?.id ?? "demo-user-1";
        const store = resolveStore(userId);

        if (apiDef.action === "list") {
          const rows = await store.list(modelName);
          return res.json({ data: rows });
        }

        if (apiDef.action === "get") {
          const row = await store.get(modelName, String(req.params.id));
          return row ? res.json({ data: row }) : res.status(404).json({ error: "Record not found" });
        }

        if (apiDef.action === "create") {
          const row = await store.create(modelName, req.body ?? {}, model.fields);
          return res.status(201).json({ data: row });
        }

        if (apiDef.action === "update") {
          const row = await store.update(modelName, String(req.params.id), req.body ?? {}, model.fields);
          return row ? res.json({ data: row }) : res.status(404).json({ error: "Record not found" });
        }

        if (apiDef.action === "delete") {
          const ok = await store.delete(modelName, String(req.params.id));
          return ok ? res.status(204).send() : res.status(404).json({ error: "Record not found" });
        }

        return res.status(501).json({ error: `Action '${apiDef.action}' is not implemented yet` });
      } catch (error) {
        return res.status(500).json({ error: error instanceof Error ? error.message : "Unknown server error" });
      }
    });

    (app as any)[method](endpoint, ...handlers);
  }

  app.get("/runtime/config", (_req, res) => {
    res.json({
      app: config.app,
      pages: config.pages,
      models: config.models,
      apis: config.apis,
    });
  });

  app.get("/health", (_req, res) => {
    res.json({ ok: true, app: config.app.name, models: config.models.length, apis: config.apis.length });
  });

  const port = Number(process.env.PORT ?? 4000);
  app.listen(port, () => {
    console.log(`API running on http://localhost:${port}`);
  });
}

bootstrap().catch((error) => {
  console.error("Failed to start API", error);
  process.exit(1);
});
