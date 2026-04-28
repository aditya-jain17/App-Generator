"use client";

export interface FooterProps {
  appName?: string;
}

export function Footer({ appName = "AppGen" }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="app-footer">
      <div className="footer-container">
        <div className="footer-section">
          <h4 className="footer-title">About</h4>
          <p className="footer-description">
            {appName} - Dynamic application runtime from JSON configurations.
            Build full-stack apps without writing code.
          </p>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">Features</h4>
          <ul className="footer-links">
            <li><a href="#features">Dynamic UI</a></li>
            <li><a href="#features">Auto APIs</a></li>
            <li><a href="#features">PostgreSQL</a></li>
            <li><a href="#features">Auth</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">Resources</h4>
          <ul className="footer-links">
            <li><a href="/studio">Config Studio</a></li>
            <li><a href="/workspace">Workspace</a></li>
            <li><a href="/">Dashboard</a></li>
            <li><a href="#docs">Documentation</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">Legal</h4>
          <ul className="footer-links">
            <li><a href="#privacy">Privacy Policy</a></li>
            <li><a href="#terms">Terms of Service</a></li>
            <li><a href="#contact">Contact</a></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-bottom-content">
          <p className="footer-copyright">
            © {currentYear} {appName}. All rights reserved. • Built with Next.js, Express & PostgreSQL
          </p>
          <div className="footer-badges">
            <span className="badge">System Ready</span>
            <span className="badge">Production Ready</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
