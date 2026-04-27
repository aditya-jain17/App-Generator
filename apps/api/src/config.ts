import fs from "node:fs";
import path from "node:path";
import { parseConfig, type AppConfig } from "@app/shared";

export function loadConfig(): AppConfig {
  const explicitPath = process.env.CONFIG_PATH
    ? path.resolve(process.cwd(), process.env.CONFIG_PATH)
    : null;

  const candidates = [
    explicitPath,
    path.resolve(process.cwd(), "configs/config.example.json"),
    path.resolve(__dirname, "../../../configs/config.example.json"),
    path.resolve(__dirname, "../../configs/config.example.json"),
  ].filter((v): v is string => Boolean(v));

  const configPath = candidates.find((candidate) => fs.existsSync(candidate));
  if (!configPath) {
    throw new Error("Could not locate config file. Set CONFIG_PATH env var or create configs/config.example.json");
  }

  const raw = fs.readFileSync(configPath, "utf8");
  const parsed = parseConfig(JSON.parse(raw));

  for (const warning of parsed.warnings) {
    console.warn(`[CONFIG-WARN] ${warning.path}: ${warning.message}`);
  }

  if (!parsed.isValid) {
    const formatted = parsed.errors.map((e) => `${e.path}: ${e.message}`).join("\n");
    throw new Error(`Config validation failed:\n${formatted}`);
  }

  return parsed.config;
}
