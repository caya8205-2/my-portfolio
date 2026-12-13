import { IncomingMessage, ServerResponse } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { authenticateHttpRequest, sendUnauthorized, setCorsHeaders } from "./oauth.js";
import { createCmsMcpServer } from "./server.js";

export interface McpHttpOptions {
  mcpPath?: string;
  parsedBody?: unknown;
}

/** Handles stateless Streamable HTTP MCP requests with dual Bearer API Key / OAuth auth. */
export async function handleMcpHttpRequest(
  req: IncomingMessage,
  res: ServerResponse,
  options: McpHttpOptions = {}
): Promise<void> {
  const mcpPath = options.mcpPath ?? "/mcp";

  setCorsHeaders(res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  const auth = await authenticateHttpRequest(req);
  if (!auth.ok) {
    sendUnauthorized(req, res, mcpPath);
    return;
  }

  const server = createCmsMcpServer({
    allowLocalFileUpload: false,
    authMode: auth.mode,
    userEmail: auth.email,
  });

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, options.parsedBody);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal MCP transport error";
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32603, message },
          id: null,
        })
      );
    }
    void transport.close();
    void server.close();
  }
}
