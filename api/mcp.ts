import type { IncomingMessage, ServerResponse } from "node:http";
import { loadLocalEnv } from "../mcp/src/env.js";
import { handleMcpHttpRequest } from "../mcp/src/http-handler.js";

type VercelRequest = IncomingMessage & { body?: unknown };

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  loadLocalEnv();
  const rawPath = (req.url || "/api/mcp").split("?")[0];
  const mcpPath = rawPath === "/mcp" ? "/mcp" : "/api/mcp";
  await handleMcpHttpRequest(req, res, {
    mcpPath,
    parsedBody: req.body,
  });
}
