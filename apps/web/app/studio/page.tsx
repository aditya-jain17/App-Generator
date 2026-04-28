"use client";

import { useEffect, useMemo, useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type RuntimeModel = { name: string; fields?: Array<{ name: string }> };
type RuntimePage = { route: string };

type ParsedPreview = {
  appName: string;
  models: RuntimeModel[];
  pages: RuntimePage[];
  apis: Array<{ endpoint: string; method: string }>;
};

function parsePreview(raw: string): ParsedPreview | null {
  try {
    const data = JSON.parse(raw) as {
      app?: { name?: string };
      models?: RuntimeModel[];
      pages?: RuntimePage[];
      apis?: Array<{ endpoint: string; method: string }>;
    };

    return {
      appName: data.app?.name ?? "Untitled App",
      models: Array.isArray(data.models) ? data.models : [],
      pages: Array.isArray(data.pages) ? data.pages : [],
      apis: Array.isArray(data.apis) ? data.apis : [],
    };
  } catch {
    return null;
  }
}

export default function StudioPage() {
  const [rawConfig, setRawConfig] = useState("{}");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    async function load() {
      try {
        setBusy(true);
        const res = await fetch(`${API_BASE_URL}/studio/config`, { cache: "no-store" });
        const payload = (await res.json()) as { data?: { raw?: string }; error?: string };
        if (!res.ok || !payload.data?.raw) {
          setMessage(payload.error ?? "Failed to load config");
          return;
        }
        setRawConfig(payload.data.raw);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Failed to load config");
      } finally {
        setBusy(false);
      }
    }

    load();
  }, []);

  async function saveConfig() {
    try {
      setBusy(true);
      setMessage("");
      setWarnings([]);

      const res = await fetch(`${API_BASE_URL}/studio/config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: rawConfig }),
      });

      const payload = (await res.json()) as {
        data?: { message?: string; warnings?: Array<{ path: string; message: string }> };
        error?: string;
        details?: Array<{ path: string; message: string }>;
      };

      if (!res.ok) {
        const detailMsg = (payload.details ?? []).map((d) => `${d.path}: ${d.message}`).join(" | ");
        setMessage(payload.error ? `${payload.error}${detailMsg ? ` -> ${detailMsg}` : ""}` : "Save failed");
        return;
      }

      setMessage(payload.data?.message ?? "Saved");
      setWarnings((payload.data?.warnings ?? []).map((w) => `${w.path}: ${w.message}`));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  const preview = useMemo(() => parsePreview(rawConfig), [rawConfig]);

  return (
    <div className="studio-root">
      <aside className="studio-sidebar">
        <div>
          <div className="studio-logo">AppGen</div>
          <div className="studio-sub">DEV PLATFORM</div>
        </div>
        <nav className="studio-nav">
          <a href="/projects">Dashboard</a>
          <a href="/projects">Projects</a>
          <a href="/studio" className="active">Studio</a>
          <a href="/workspace">Runtime</a>
        </nav>
        <div className="studio-bottom-links">
          <a href="/workspace">Open Runtime</a>
          <a href="/">Home</a>
        </div>
      </aside>

      <section className="studio-main">
        <header className="studio-topbar">
          <div className="studio-file">configs/config.example.json</div>
          <div className="studio-title">CONFIG STUDIO</div>
          <div className="studio-actions">
            <button className="studio-btn secondary" type="button" onClick={() => location.reload()} disabled={busy}>Reload</button>
            <button className="studio-btn primary" type="button" onClick={saveConfig} disabled={busy}>{busy ? "Saving..." : "Save Changes"}</button>
          </div>
        </header>

        <div className="studio-content">
          <div className="studio-editor-panel">
            <div className="studio-panel-head">
              <span>EDITOR</span>
              <small>UTF-8</small>
            </div>
            <textarea className="studio-editor-textarea" value={rawConfig} onChange={(e) => setRawConfig(e.target.value)} spellCheck={false} />
            {message ? <div className="studio-message">{message}</div> : null}
            {warnings.length > 0 ? (
              <div className="studio-warning-list">
                {warnings.map((w) => <small key={w}>{w}</small>)}
              </div>
            ) : null}
          </div>

          <div className="studio-preview-panel">
            <div className="studio-panel-head">
              <span>LIVE PREVIEW</span>
            </div>

            {!preview ? (
              <div className="studio-preview-empty">Invalid JSON. Fix syntax to see preview summary.</div>
            ) : (
              <>
                <div className="preview-header">
                  <div>
                    <h3>{preview.appName}</h3>
                    <p>{preview.models.length} models • {preview.pages.length} pages • {preview.apis.length} APIs</p>
                  </div>
                  <a className="studio-btn secondary" href="/workspace">Open Workspace</a>
                </div>

                <div className="preview-metrics">
                  <article>
                    <small>MODELS</small>
                    <h4>{preview.models.length}</h4>
                    <p>Dynamic entities</p>
                  </article>
                  <article>
                    <small>PAGES</small>
                    <h4>{preview.pages.length}</h4>
                    <p>Runtime routes</p>
                  </article>
                  <article>
                    <small>APIS</small>
                    <h4>{preview.apis.length}</h4>
                    <p>Generated endpoints</p>
                  </article>
                </div>

                <div className="preview-table-card">
                  <div className="preview-table-toolbar">
                    <input placeholder="Preview only: update JSON and click Save" readOnly />
                  </div>
                  <table>
                    <thead>
                      <tr>
                        <th>MODEL</th>
                        <th>FIELDS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.models.length === 0 ? (
                        <tr><td colSpan={2}>No models found in config.</td></tr>
                      ) : (
                        preview.models.map((m) => (
                          <tr key={m.name}>
                            <td>{m.name}</td>
                            <td>{m.fields?.length ?? 0}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>

        <footer className="studio-footer">
          <span>APPGEN ENGINEERING. SYSTEM READY.</span>
          <span>Save config then restart API for route-level changes.</span>
        </footer>
      </section>
    </div>
  );
}
