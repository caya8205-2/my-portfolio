import type { IncomingMessage, ServerResponse } from "node:http";
import { loadLocalEnv } from "../../mcp/src/env.js";
import { handleTokenRequest } from "../../mcp/src/oauth.js";

type VercelRequest = IncomingMessage & { body?: unknown };

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  loadLocalEnv();
  await handleTokenRequest(req, res, req.body);
}
