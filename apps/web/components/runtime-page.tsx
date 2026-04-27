"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createModelRow,
  fetchModelRows,
  fetchRuntimeConfig,
  type RuntimeConfigPayload,
  type RuntimeComponent,
  type RuntimeModelDef,
  type RuntimePageDef,
} from "../lib/runtime";

type LoadState = "loading" | "ready" | "error";

export function RuntimePage({ path }: { path: string }) {
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState<string>("");
  const [config, setConfig] = useState<RuntimeConfigPayload | null>(null);
  const [rowsByModel, setRowsByModel] = useState<Record<string, Record<string, unknown>[]>>({});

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
              nextRows[model] = await fetchModelRows(model);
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
  }, []);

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

  if (state === "loading") {
    return <main><div className="card">Loading runtime config...</div></main>;
  }

  if (state === "error") {
    return <main><div className="card">Runtime error: {error}</div></main>;
  }

  if (!page) {
    return <main><div className="card">No page found for route: {path}</div></main>;
  }

  return (
    <main className="grid">
      <div className="card">
        <h1 style={{ margin: 0 }}>{config?.app.name}</h1>
        <p style={{ marginBottom: 0 }}>{page.title}</p>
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
                onDataChange={async (modelName) => {
                  const updated = await fetchModelRows(modelName);
                  setRowsByModel((prev) => ({ ...prev, [modelName]: updated }));
                }}
              />
            </div>
          );
        })}
      </div>
    </main>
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
  onDataChange,
}: {
  component: RuntimeComponent;
  rowsByModel: Record<string, Record<string, unknown>[]>;
  model: RuntimeModelDef | null;
  onDataChange: (modelName: string) => Promise<void>;
}) {
  if (component.type === "StatCard") {
    const modelName = typeof component.props.model === "string" ? component.props.model : "";
    const label = typeof component.props.label === "string" ? component.props.label : "Stat";
    const rows = rowsByModel[modelName] ?? [];
    return (
      <div>
        <span className="badge">StatCard</span>
        <h3>{label}</h3>
        <p style={{ fontSize: 32, margin: 0 }}>{rows.length}</p>
      </div>
    );
  }

  if (component.type === "DataTable") {
    if (!model) return <p>DataTable needs a valid model.</p>;
    const rows = rowsByModel[model.name] ?? [];
    const columns = Array.isArray(component.props.columns)
      ? (component.props.columns.filter((x): x is string => typeof x === "string"))
      : model.fields.map((f) => f.name).slice(0, 5);

    return (
      <div>
        <span className="badge">DataTable</span>
        <h3>{model.name}</h3>
        <table className="table">
          <thead>
            <tr>{columns.map((col) => <th key={col}>{col}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>No data</td>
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
    if (!model) return <p>Form needs a valid model.</p>;
    const allowedFields = Array.isArray(component.props.fields)
      ? component.props.fields.filter((f): f is string => typeof f === "string")
      : model.fields.map((f) => f.name);
    return <DynamicForm model={model} fields={allowedFields} onDataChange={onDataChange} />;
  }

  return (
    <div>
      <span className="badge">Fallback</span>
      <h3>Unknown component: {component.type}</h3>
      <p>This component type is not registered yet.</p>
    </div>
  );
}

function DynamicForm({
  model,
  fields,
  onDataChange,
}: {
  model: RuntimeModelDef;
  fields: string[];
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
      await createModelRow(model.name, values);
      setValues({});
      setMessage("Saved");
      await onDataChange(model.name);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed to save");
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
            placeholder={`Enter ${field.name}`}
          />
        </label>
      ))}

      <button type="button" disabled={submitting} onClick={submit}>
        {submitting ? "Saving..." : "Save"}
      </button>

      {message ? <small>{message}</small> : null}
    </div>
  );
}
