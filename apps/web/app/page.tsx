import Link from "next/link";

const featureCards = [
  {
    title: "⚡ Dynamic UI",
    description: "Render forms, tables, and dashboard blocks directly from JSON configuration.",
  },
  {
    title: "🔌 Instant APIs",
    description: "Generate CRUD APIs from models/actions with auth and validation-ready hooks.",
  },
  {
    title: "🚀 Post-Creation",
    description: "Extend generated apps with CSV import, localization, and new modules without rewrites.",
  },
];

export default function HomePage() {
  return (
    <div className="landing-root">
      <header className="landing-nav">
        <div className="landing-brand">⚙️ AppGen</div>
        <nav>
          <a href="#features">Features</a>
          <a href="#stack">Stack</a>
          <Link href="/workspace">Workspace</Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div>
          <h1>JSON in. App out.</h1>
          <p>
            Build production-ready internal apps from imperfect config files with dynamic UI, APIs, auth, and PostgreSQL
            persistence. Deploy instantly, modify anytime.
          </p>
          <div className="landing-actions">
            <Link href="/workspace" className="landing-btn primary">🚀 Open Workspace</Link>
            <a href="#features" className="landing-btn secondary">📚 View Features</a>
          </div>
        </div>

        <div className="landing-code-card">
          <div className="dot-row">
            <span />
            <span />
            <span />
          </div>
          <pre>{`{
  "app": {
    "name": "CRM",
    "description": "Sales pipeline"
  },
  "models": [
    { "name": "Contact" }
  ],
  "pages": [
    {
      "route": "/",
      "layout": "dashboard",
      "components": [
        {
          "type": "StatCard",
          "props": { "model": "Contact" }
        }
      ]
    }
  ]
}`}</pre>
        </div>
      </section>

      <section id="features" className="landing-section">
        <h2>Engineered for Velocity</h2>
        <p className="sub">Built to handle incomplete configurations & real-world edge cases.</p>
        <div className="landing-grid-3">
          {featureCards.map((card) => (
            <article key={card.title} className="landing-panel">
              <h3>{card.title}</h3>
              <p>{card.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section landing-center-block">
        <h2>Built for Builders</h2>
        <p>
          No vendor lock-in. You own the code, repository, and deployment pipeline from day one.
        </p>
        <div className="brand-row">
          <span>🔐 SECURE</span>
          <span>⚡ FAST</span>
          <span>🔄 FLEXIBLE</span>
          <span>📦 COMPLETE</span>
          <span>🌍 SCALABLE</span>
        </div>
      </section>

      <section id="stack" className="landing-section split">
        <div className="landing-panel visual">
          <div className="visual-badge">🎯 System Ready</div>
          <h3>Native GitHub Export</h3>
          <p>Export clean TypeScript codebase and continue iterating outside the generator.</p>
        </div>
        <div className="landing-panel wide">
          <h2>Control the Source</h2>
          <p>Customize every hook, component, and schema while keeping runtime generation intact.</p>
          <ul>
            <li>✅ Next.js 14 App Router standards</li>
            <li>✅ Express + TypeScript dynamic API execution</li>
            <li>✅ PostgreSQL JSONB user-scoped storage</li>
            <li>✅ Email/password + OTP authentication</li>
            <li>✅ CSV import with row-level validation</li>
            <li>✅ Multi-language localization (i18n)</li>
          </ul>
        </div>
      </section>

      <section className="landing-section">
        <h2>Capabilities Built In</h2>
        <div className="landing-grid-3">
          <div className="landing-panel">
            <h3>🗄️ Database Schema</h3>
            <p>Auto-generate PostgreSQL tables from JSON model definitions. Handle schema evolution gracefully.</p>
          </div>
          <div className="landing-panel">
            <h3>🔐 Authentication</h3>
            <p>Email/password + OTP login, JWT tokens, user-scoped data isolation. Extensible to OAuth, SAML.</p>
          </div>
          <div className="landing-panel">
            <h3>📊 Components</h3>
            <p>StatCard, DataTable, Form, and more. Easy to extend with your own component library.</p>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div>
          <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>© 2026 AppGen • Built with Next.js + Express + PostgreSQL</p>
          <p style={{ margin: 0, fontSize: 12, color: "#6b7d96" }}>Full-stack config-driven application generator</p>
        </div>
        <div style={{ textAlign: "right" }}>
          <a href="/studio">Config Studio</a>
          <span style={{ margin: "0 12px", color: "#4b5a72" }}>•</span>
          <a href="/workspace">Workspace</a>
          <span style={{ margin: "0 12px", color: "#4b5a72" }}>•</span>
          <a href="#docs">Documentation</a>
        </div>
      </footer>
    </div>
  );
}

        </div>
      </section>

      <section className="landing-section">
        <div className="cta-panel">
          <div>
            <h2>Start Building.</h2>
            <p>Ship your first config-driven app with auth, APIs, CSV import, and localization.</p>
            <div className="landing-actions">
              <Link href="/workspace" className="landing-btn primary">Launch Workspace</Link>
              <a href="#stack" className="landing-btn secondary">Talk to Team</a>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <span>APPGEN ENGINEERING © 2026</span>
        <div className="footer-links">
          <a href="#features">Features</a>
          <a href="#stack">Architecture</a>
          <Link href="/workspace">Launch Runtime</Link>
        </div>
      </footer>
    </div>
  );
}
