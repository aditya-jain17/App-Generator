import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { loadConfig } from "./config";
import { InMemoryStore } from "./store";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const config = loadConfig();
const store = new InMemoryStore(config.models);
const modelMap = new Map(config.models.map((m) => [m.name, m]));

for (const apiDef of config.apis) {
  const method = apiDef.method.toLowerCase() as "get" | "post" | "put" | "patch" | "delete";
  const endpoint = apiDef.endpoint;

  app[method](endpoint, (req, res) => {
    try {
      const modelName = apiDef.model;
      const model = modelName ? modelMap.get(modelName) : undefined;

      if (!modelName || !model) {
        return res.status(400).json({ error: "Model missing or unknown for endpoint", endpoint });
      }

      if (apiDef.action === "list") {
        return res.json({ data: store.list(modelName) });
      }

      if (apiDef.action === "get") {
        const row = store.get(modelName, String(req.params.id));
        return row ? res.json({ data: row }) : res.status(404).json({ error: "Record not found" });
      }

      if (apiDef.action === "create") {
        const row = store.create(modelName, req.body ?? {}, model.fields);
        return res.status(201).json({ data: row });
      }

      if (apiDef.action === "update") {
        const row = store.update(modelName, String(req.params.id), req.body ?? {}, model.fields);
        return row ? res.json({ data: row }) : res.status(404).json({ error: "Record not found" });
      }

      if (apiDef.action === "delete") {
        const ok = store.delete(modelName, String(req.params.id));
        return ok ? res.status(204).send() : res.status(404).json({ error: "Record not found" });
      }

      return res.status(501).json({ error: `Action '${apiDef.action}' is not implemented yet` });
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : "Unknown server error" });
    }
  });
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
