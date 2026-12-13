import type { IncomingMessage, ServerResponse } from "node:http";
import { loadLocalEnv } from "../../mcp/src/env.js";
import { handleAuthorizeRequest } from "../../mcp/src/oauth.js";

type VercelRequest = IncomingMessage & { body?: unknown };

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  loadLocalEnv();
  await handleAuthorizeRequest(req, res, req.body);
}
