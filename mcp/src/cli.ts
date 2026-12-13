#!/usr/bin/env node
import http from "node:http";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { getMcpConfig, loadLocalEnv } from "./env.js";
import { handleMcpHttpRequest } from "./http-handler.js";
import {
  handleAuthorizeRequest,
  handleMetadataRequest,
  handleRegisterRequest,
  handleTokenRequest,
  setCorsHeaders,
} from "./oauth.js";
import { createCmsMcpServer } from "./server.js";

function parseArgs(argv: string[]) {
  let mode: "stdio" | "http" = "stdio";
  let portOverride: number | undefined;
  let hostOverride: string | undefined;
  let showHelp = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--http") {
      mode = "http";
    } else if (arg === "--stdio") {
      mode = "stdio";
    } else if (arg === "--port" && argv[i + 1]) {
      const parsed = Number(argv[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) portOverride = Math.floor(parsed);
      i += 1;
    } else if (arg === "--host" && argv[i + 1]) {
      hostOverride = argv[i + 1];
      i += 1;
    } else if (arg === "-h" || arg === "--help") {
      showHelp = true;
    }
  }

  return { mode, portOverride, hostOverride, showHelp };
}

async function runStdio() {
  const server = createCmsMcpServer({
    allowLocalFileUpload: true,
    authMode: "stdio",
  });
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

async function runHttp(host: string, port: number) {
  const httpServer = http.createServer((req, res) => {
    const rawPath = (req.url || "/").split("?")[0];

    void (async () => {
      if (
        rawPath === "/.well-known/oauth-protected-resource" ||
        rawPath.startsWith("/.well-known/oauth-protected-resource/")
      ) {
        handleMetadataRequest(req, res, "protected-resource", "/mcp");
        return;
      }

      if (rawPath === "/.well-known/oauth-authorization-server") {
        handleMetadataRequest(req, res, "authorization-server", "/mcp");
        return;
      }

      if (rawPath === "/api/oauth/register") {
        await handleRegisterRequest(req, res);
        return;
      }

      if (rawPath === "/api/oauth/authorize") {
        await handleAuthorizeRequest(req, res);
        return;
      }

      if (rawPath === "/api/oauth/token") {
        await handleTokenRequest(req, res);
        return;
      }

      if (rawPath === "/mcp" || rawPath === "/api/mcp") {
        await handleMcpHttpRequest(req, res, { mcpPath: rawPath });
        return;
      }

      if (rawPath === "/health") {
        setCorsHeaders(res);
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ ok: true, service: "portfolio-cms-mcp", transport: "http" }));
        return;
      }

      res.statusCode = 404;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: `Not found: ${rawPath}` }));
    })().catch((err) => {
      console.error("[portfolio-cms-mcp] unhandled HTTP error:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "Internal server error" }));
      }
    });
  });

  await new Promise<void>((resolve) => {
    httpServer.listen(port, host, () => resolve());
  });

  console.error(`[portfolio-cms-mcp] HTTP transport listening at http://${host}:${port}/mcp`);
  console.error(`[portfolio-cms-mcp] OAuth metadata at http://${host}:${port}/.well-known/oauth-protected-resource`);
}

async function main() {
  loadLocalEnv();
  const { mode, portOverride, hostOverride, showHelp } = parseArgs(process.argv.slice(2));

  if (showHelp) {
    console.error(
      "Usage: portfolio-cms-mcp [--stdio | --http] [--host 127.0.0.1] [--port 3333]"
    );
    process.exit(0);
  }

  if (mode === "http") {
    const cfg = getMcpConfig();
    await runHttp(hostOverride || cfg.host, portOverride || cfg.port);
    return;
  }

  await runStdio();
}

main().catch((err) => {
  console.error("[portfolio-cms-mcp] fatal:", err);
  process.exit(1);
});
