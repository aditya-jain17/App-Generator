"use client";

import { Header, type HeaderProps } from "./header";
import { Footer } from "./footer";

interface LayoutProps extends HeaderProps {
  children: React.ReactNode;
  appName?: string;
  hideHeader?: boolean;
  hideFooter?: boolean;
}

export function AppLayout({
  children,
  appName = "AppGen",
  hideHeader = false,
  hideFooter = false,
  ...headerProps
}: LayoutProps) {
  return (
    <div className="app-layout">
      {!hideHeader && <Header {...headerProps} />}
      
      <main className="app-main">
        {children}
      </main>
      
      {!hideFooter && <Footer appName={appName} />}
    </div>
  );
}
