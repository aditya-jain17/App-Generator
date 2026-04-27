import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Config Runtime Web",
  description: "Dynamic renderer from JSON config",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
