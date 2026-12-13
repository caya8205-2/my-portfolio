import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let envLoaded = false;

function parseEnvContent(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const withoutExport = line.startsWith("export ") ? line.slice(7).trim() : line;
    const eqIndex = withoutExport.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = withoutExport.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    let value = withoutExport.slice(eqIndex + 1).trim();
    const hasDoubleQuotes = value.startsWith('"') && value.endsWith('"') && value.length >= 2;
    const hasSingleQuotes = value.startsWith("'") && value.endsWith("'") && value.length >= 2;
    if (hasDoubleQuotes || hasSingleQuotes) {
      value = value.slice(1, -1);
    } else {
      const commentIdx = value.indexOf(" #");
      if (commentIdx !== -1) value = value.slice(0, commentIdx).trim();
    }

    result[key] = value;
  }
  return result;
}

function findRepoRoot(): string {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    process.cwd(),
    path.resolve(moduleDir, "../.."),
    path.resolve(moduleDir, ".."),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, ".env.local")) || fs.existsSync(path.join(dir, "package.json"))) {
      return dir;
    }
  }
  return process.cwd();
}

/**
 * Loads `.env.local` and `.env` into `process.env` without overwriting existing
 * shell/deployment variables. Safe in both local stdio/HTTP and serverless runs.
 */
export function loadLocalEnv(rootDir?: string): void {
  if (envLoaded) return;
  envLoaded = true;

  const baseDir = rootDir ?? findRepoRoot();
  const mergedFromFiles: Record<string, string> = {};

  for (const filename of [".env", ".env.local"]) {
    const filePath = path.join(baseDir, filename);
    if (!fs.existsSync(filePath)) continue;
    try {
      const parsed = parseEnvContent(fs.readFileSync(filePath, "utf8"));
      Object.assign(mergedFromFiles, parsed);
    } catch {
      // Ignore unreadable env file; missing required keys fail clearly when used.
    }
  }

  for (const [key, value] of Object.entries(mergedFromFiles)) {
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export interface McpRuntimeConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
  apiKey: string;
  oauthSeed: string;
  host: string;
  port: number;
  publicUrl: string;
}

/** Reads server-side MCP and Supabase configuration from environment variables. */
export function getMcpConfig(): McpRuntimeConfig {
  loadLocalEnv();

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();
  const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const apiKey = (process.env.CMS_MCP_API_KEY || "").trim();
  const oauthSeed = (
    process.env.CMS_MCP_OAUTH_SECRET ||
    apiKey ||
    supabaseServiceRoleKey
  ).trim();
  const host = (process.env.CMS_MCP_HOST || "127.0.0.1").trim();
  const rawPort = Number(process.env.CMS_MCP_PORT || "3333");
  const port = Number.isFinite(rawPort) && rawPort > 0 ? Math.floor(rawPort) : 3333;
  const publicUrl = (process.env.CMS_MCP_PUBLIC_URL || "").trim().replace(/\/+$/, "");

  return {
    supabaseUrl,
    supabaseAnonKey,
    supabaseServiceRoleKey,
    apiKey,
    oauthSeed,
    host,
    port,
    publicUrl,
  };
}

/** Derives a 32-byte HMAC signing key for stateless OAuth tokens. */
export function getOAuthSigningKey(): Buffer {
  const { oauthSeed } = getMcpConfig();
  if (!oauthSeed) {
    throw new Error(
      "OAuth signing secret is not configured. Set CMS_MCP_OAUTH_SECRET (or CMS_MCP_API_KEY / SUPABASE_SERVICE_ROLE_KEY)."
    );
  }
  return crypto.createHmac("sha256", oauthSeed).update("portfolio-cms-mcp-oauth-v1").digest();
}
