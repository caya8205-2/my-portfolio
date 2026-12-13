import type { IncomingMessage, ServerResponse } from "node:http";
import { loadLocalEnv } from "../../mcp/src/env.js";
import { handleMetadataRequest, resolveOrigin } from "../../mcp/src/oauth.js";

type VercelRequest = IncomingMessage & {
  query?: Record<string, string | string[] | undefined>;
};

export default function handler(req: VercelRequest, res: ServerResponse): void {
  loadLocalEnv();
  const parsedUrl = new URL(req.url || "/api/oauth/metadata", resolveOrigin(req));
  const queryType = req.query?.type ?? parsedUrl.searchParams.get("type") ?? "protected-resource";
  const resolvedType =
    (Array.isArray(queryType) ? queryType[0] : queryType) === "authorization-server"
      ? "authorization-server"
      : "protected-resource";

  handleMetadataRequest(req, res, resolvedType, "/mcp");
}
