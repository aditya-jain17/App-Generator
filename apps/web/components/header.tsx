"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface HeaderProps {
  email?: string;
  onLogout?: () => void;
  locale?: string;
  locales?: string[];
  onLocaleChange?: (locale: string) => void;
  t?: (key: string, fallback: string) => string;
}

export function Header({ 
  email, 
  onLogout, 
  locale = "en", 
  locales = ["en", "hi"],
  onLocaleChange,
  t = (_, fallback) => fallback 
}: HeaderProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className="app-header">
      <div className="header-container">
        <div className="header-left">
          <Link href="/" className="app-logo">
            <span className="logo-icon">⚙️</span>
            <span className="logo-text">AppGen</span>
          </Link>
          <nav className="header-nav">
            <Link href="/" className="nav-link">Dashboard</Link>
            <Link href="/workspace" className="nav-link">Workspace</Link>
            <Link href="/studio" className="nav-link">Studio</Link>
          </nav>
        </div>

        <div className="header-right">
          <div className="locale-switcher">
            {locales.map((loc) => (
              <button
                key={loc}
                className={`locale-btn ${locale === loc ? "active" : ""}`}
                onClick={() => onLocaleChange?.(loc)}
                title={`Switch to ${loc.toUpperCase()}`}
              >
                {loc.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="header-divider" />

          {email ? (
            <div className="user-menu-wrapper">
              <button 
                className="user-btn"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                <span className="user-avatar">{email[0].toUpperCase()}</span>
                <span className="user-email">{email}</span>
                <span className="chevron">▼</span>
              </button>

              {showUserMenu && (
                <div className="user-dropdown">
                  <div className="dropdown-header">{t('loggedIn', 'Logged in as')}</div>
                  <button 
                    className="dropdown-item logout-btn"
                    onClick={() => {
                      onLogout?.();
                      setShowUserMenu(false);
                    }}
                  >
                    {t('logout', 'Logout')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/workspace" className="header-login-btn">
              {t('login', 'Login')}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
