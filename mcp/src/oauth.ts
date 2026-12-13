import crypto from "node:crypto";
import { IncomingMessage, ServerResponse } from "node:http";
import { getMcpConfig, getOAuthSigningKey } from "./env.js";
import { isAdminUserId, verifyAdminCredentials } from "./supabase-admin.js";

const AUTH_REQUEST_TTL_SEC = 10 * 60;
const AUTH_CODE_TTL_SEC = 5 * 60;
const ACCESS_TOKEN_TTL_SEC = 60 * 60;
const REFRESH_TOKEN_TTL_SEC = 30 * 24 * 60 * 60;

const SUPPORTED_SCOPES = ["cms:read", "cms:write"];

interface SignedClientPayload {
  typ: "client";
  cid: string;
  name: string;
  redirectUris: string[];
  iat: number;
}

interface SignedAuthRequestPayload {
  typ: "req";
  clientId: string;
  clientName: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
  scope: string;
  exp: number;
}

interface SignedAuthCodePayload {
  typ: "code";
  sub: string;
  email: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  scope: string;
  exp: number;
}

interface SignedTokenPayload {
  typ: "at" | "rt";
  sub: string;
  email: string;
  clientId: string;
  scope: string;
  iat: number;
  exp: number;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, "base64url");
}

function signToken(prefix: string, payload: object): string {
  const key = getOAuthSigningKey();
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", key).update(`${prefix}.${encodedPayload}`).digest("base64url");
  return `${prefix}_${encodedPayload}.${sig}`;
}

function verifyToken<T extends object>(prefix: string, token: string): T | null {
  try {
    const key = getOAuthSigningKey();
    const expectedPrefix = `${prefix}_`;
    if (!token.startsWith(expectedPrefix)) return null;

    const rest = token.slice(expectedPrefix.length);
    const dotIdx = rest.lastIndexOf(".");
    if (dotIdx <= 0) return null;

    const encodedPayload = rest.slice(0, dotIdx);
    const providedSig = rest.slice(dotIdx + 1);
    const expectedSig = crypto
      .createHmac("sha256", key)
      .update(`${prefix}.${encodedPayload}`)
      .digest("base64url");

    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const parsed = JSON.parse(base64UrlDecode(encodedPayload).toString("utf8")) as T & { exp?: unknown };
    if (typeof parsed.exp === "number" && Math.floor(Date.now() / 1000) > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function constantTimeEquals(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function firstHeader(req: IncomingMessage, name: string): string {
  const value = req.headers[name.toLowerCase()];
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

/** Resolves the public origin (protocol + host) for metadata URLs and redirects. */
export function resolveOrigin(req: IncomingMessage): string {
  const { publicUrl } = getMcpConfig();
  if (publicUrl) return publicUrl;

  const host = firstHeader(req, "x-forwarded-host") || firstHeader(req, "host") || "127.0.0.1:3333";
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  const proto = firstHeader(req, "x-forwarded-proto") || (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}

export function setCorsHeaders(res: ServerResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-API-Key, Mcp-Session-Id, MCP-Protocol-Version"
  );
  res.setHeader("Access-Control-Expose-Headers", "Mcp-Session-Id, WWW-Authenticate");
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  setCorsHeaders(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function sendHtml(res: ServerResponse, status: number, html: string): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  res.end(html);
}

async function readRawBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function readBodyParams(
  req: IncomingMessage,
  preParsed?: unknown
): Promise<Record<string, unknown>> {
  if (preParsed && typeof preParsed === "object" && !Buffer.isBuffer(preParsed)) {
    return preParsed as Record<string, unknown>;
  }

  const raw =
    typeof preParsed === "string"
      ? preParsed
      : Buffer.isBuffer(preParsed)
        ? preParsed.toString("utf8")
        : await readRawBody(req);

  const trimmed = raw.trim();
  if (!trimmed) return {};

  const contentType = firstHeader(req, "content-type").toLowerCase();
  if (contentType.includes("application/json") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  const form = new URLSearchParams(trimmed);
  const out: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) {
    out[k] = v;
  }
  return out;
}

function isAllowedRedirectUri(rawUri: string): boolean {
  try {
    const parsed = new URL(rawUri);
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname === "[::1]")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function buildResourcePathFromMetadataUrl(req: IncomingMessage, fallbackMcpPath: string): string {
  const rawUrl = (req.url || "").split("?")[0];
  const prefix = "/.well-known/oauth-protected-resource";
  if (rawUrl.startsWith(prefix)) {
    const suffix = rawUrl.slice(prefix.length);
    if (suffix && suffix !== "/") {
      return suffix.startsWith("/") ? suffix : `/${suffix}`;
    }
  }
  return fallbackMcpPath;
}

/** Handles `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`. */
export function handleMetadataRequest(
  req: IncomingMessage,
  res: ServerResponse,
  type: "protected-resource" | "authorization-server",
  defaultMcpPath = "/mcp"
): void {
  if (req.method === "OPTIONS") {
    setCorsHeaders(res);
    res.statusCode = 204;
    res.end();
    return;
  }

  const origin = resolveOrigin(req);

  if (type === "protected-resource") {
    const resourcePath = buildResourcePathFromMetadataUrl(req, defaultMcpPath);
    sendJson(res, 200, {
      resource: `${origin}${resourcePath}`,
      authorization_servers: [origin],
      scopes_supported: SUPPORTED_SCOPES,
      bearer_methods_supported: ["header"],
      resource_name: "Portfolio CMS MCP Server",
    });
    return;
  }

  sendJson(res, 200, {
    issuer: origin,
    authorization_endpoint: `${origin}/api/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    registration_endpoint: `${origin}/api/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["none"],
    code_challenge_methods_supported: ["S256"],
    scopes_supported: SUPPORTED_SCOPES,
  });
}

/** RFC 7591 Dynamic Client Registration returning a stateless signed `client_id`. */
export async function handleRegisterRequest(
  req: IncomingMessage,
  res: ServerResponse,
  preParsedBody?: unknown
): Promise<void> {
  if (req.method === "OPTIONS") {
    setCorsHeaders(res);
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "invalid_request", error_description: "Use POST for client registration." });
    return;
  }

  const body = await readBodyParams(req, preParsedBody);
  const rawRedirects = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
  const redirectUris = rawRedirects.filter((u): u is string => typeof u === "string" && isAllowedRedirectUri(u));

  if (redirectUris.length === 0 || redirectUris.length !== rawRedirects.length) {
    sendJson(res, 400, {
      error: "invalid_redirect_uri",
      error_description: "redirect_uris must be a non-empty array of https or localhost http URLs.",
    });
    return;
  }

  const clientName =
    typeof body.client_name === "string" && body.client_name.trim()
      ? body.client_name.trim().slice(0, 120)
      : "MCP Client";

  const payload: SignedClientPayload = {
    typ: "client",
    cid: crypto.randomUUID(),
    name: clientName,
    redirectUris,
    iat: Math.floor(Date.now() / 1000),
  };

  const clientId = signToken("mcpc", payload);
  sendJson(res, 201, {
    client_id: clientId,
    client_name: clientName,
    redirect_uris: redirectUris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
  });
}

function renderAuthorizeHtml(options: {
  clientName: string;
  scope: string;
  oauthReqToken: string;
  email?: string;
  errorMessage?: string;
}): string {
  const safeClient = escapeHtml(options.clientName);
  const safeScope = escapeHtml(options.scope || "cms:read cms:write");
  const safeEmail = escapeHtml(options.email || "");
  const safeError = options.errorMessage ? escapeHtml(options.errorMessage) : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Authorize Portfolio CMS MCP</title>
  <style>
    :root { color-scheme: light dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
      background: #111315;
      color: #f3f4f6;
    }
    .card {
      width: 100%;
      max-width: 420px;
      padding: 28px;
      border-radius: 12px;
      border: 1px solid #2b3036;
      background: #181b1f;
    }
    h1 { margin: 0 0 8px; font-size: 1.25rem; line-height: 1.3; }
    p { margin: 0 0 18px; color: #a8b0ba; font-size: 0.92rem; line-height: 1.5; }
    .meta {
      padding: 10px 12px;
      margin-bottom: 18px;
      border-radius: 8px;
      border: 1px solid #2b3036;
      background: #121518;
      font-size: 0.85rem;
      color: #c7ced6;
    }
    .err {
      padding: 10px 12px;
      margin-bottom: 16px;
      border-radius: 8px;
      border: 1px solid #8a3434;
      background: #2f1717;
      color: #f8b4b4;
      font-size: 0.88rem;
    }
    label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 6px; }
    input[type="email"], input[type="password"] {
      width: 100%;
      min-height: 44px;
      padding: 10px 12px;
      margin-bottom: 14px;
      border-radius: 8px;
      border: 1px solid #353b43;
      background: #111315;
      color: #f3f4f6;
      font-size: 0.95rem;
    }
    button {
      width: 100%;
      min-height: 46px;
      border: 0;
      border-radius: 8px;
      background: #36a19c;
      color: #0b1111;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
    }
    button:hover { opacity: 0.92; }
  </style>
</head>
<body>
  <main class="card">
    <h1>Authorize CMS Access</h1>
    <p>Sign in with your Portfolio CMS admin account to connect <strong>${safeClient}</strong>.</p>
    <div class="meta">Requested scopes: <code>${safeScope}</code></div>
    ${safeError ? `<div class="err" role="alert">${safeError}</div>` : ""}
    <form method="post" action="/api/oauth/authorize">
      <input type="hidden" name="oauth_req" value="${escapeHtml(options.oauthReqToken)}" />
      <label for="email">Admin email</label>
      <input id="email" name="email" type="email" value="${safeEmail}" required autocomplete="username" />
      <label for="password">Password</label>
      <input id="password" name="password" type="password" required autocomplete="current-password" />
      <button type="submit">Sign in and authorize</button>
    </form>
  </main>
</body>
</html>`;
}

/** Handles OAuth 2.1 + PKCE `/api/oauth/authorize` (`GET` login page & `POST` admin sign-in). */
export async function handleAuthorizeRequest(
  req: IncomingMessage,
  res: ServerResponse,
  preParsedBody?: unknown
): Promise<void> {
  if (req.method === "GET") {
    const reqUrl = new URL(req.url || "/api/oauth/authorize", resolveOrigin(req));
    const responseType = reqUrl.searchParams.get("response_type") || "";
    const clientId = reqUrl.searchParams.get("client_id") || "";
    const redirectUri = reqUrl.searchParams.get("redirect_uri") || "";
    const codeChallenge = reqUrl.searchParams.get("code_challenge") || "";
    const codeChallengeMethod = reqUrl.searchParams.get("code_challenge_method") || "";
    const state = reqUrl.searchParams.get("state") || "";
    const scope = reqUrl.searchParams.get("scope") || "cms:read cms:write";

    const client = verifyToken<SignedClientPayload>("mcpc", clientId);
    if (!client || client.typ !== "client") {
      sendJson(res, 400, { error: "invalid_client", error_description: "Unknown or invalid client_id." });
      return;
    }
    if (!redirectUri || !client.redirectUris.includes(redirectUri)) {
      sendJson(res, 400, {
        error: "invalid_redirect_uri",
        error_description: "redirect_uri does not match registered client.",
      });
      return;
    }
    if (responseType !== "code") {
      sendJson(res, 400, { error: "unsupported_response_type", error_description: "Only response_type=code is supported." });
      return;
    }
    if (!codeChallenge || codeChallengeMethod !== "S256") {
      sendJson(res, 400, {
        error: "invalid_request",
        error_description: "PKCE with code_challenge and code_challenge_method=S256 is required.",
      });
      return;
    }

    const oauthReqToken = signToken("mcpreq", {
      typ: "req",
      clientId,
      clientName: client.name,
      redirectUri,
      codeChallenge,
      state,
      scope,
      exp: Math.floor(Date.now() / 1000) + AUTH_REQUEST_TTL_SEC,
    } satisfies SignedAuthRequestPayload);

    sendHtml(
      res,
      200,
      renderAuthorizeHtml({
        clientName: client.name,
        scope,
        oauthReqToken,
      })
    );
    return;
  }

  if (req.method === "POST") {
    const body = await readBodyParams(req, preParsedBody);
    const oauthReqToken = String(body.oauth_req ?? "");
    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");

    const reqState = verifyToken<SignedAuthRequestPayload>("mcpreq", oauthReqToken);
    if (!reqState || reqState.typ !== "req") {
      sendJson(res, 400, {
        error: "invalid_request",
        error_description: "Authorization session expired or invalid. Restart the OAuth login from your MCP client.",
      });
      return;
    }

    const admin = await verifyAdminCredentials(email, password).catch(() => null);
    if (!admin) {
      sendHtml(
        res,
        401,
        renderAuthorizeHtml({
          clientName: reqState.clientName,
          scope: reqState.scope,
          oauthReqToken,
          email,
          errorMessage: "Invalid CMS admin email or password.",
        })
      );
      return;
    }

    const code = signToken("mcpcode", {
      typ: "code",
      sub: admin.userId,
      email: admin.email,
      clientId: reqState.clientId,
      redirectUri: reqState.redirectUri,
      codeChallenge: reqState.codeChallenge,
      scope: reqState.scope,
      exp: Math.floor(Date.now() / 1000) + AUTH_CODE_TTL_SEC,
    } satisfies SignedAuthCodePayload);

    const callbackUrl = new URL(reqState.redirectUri);
    callbackUrl.searchParams.set("code", code);
    if (reqState.state) callbackUrl.searchParams.set("state", reqState.state);

    res.statusCode = 302;
    res.setHeader("Location", callbackUrl.toString());
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }

  sendJson(res, 405, { error: "invalid_request", error_description: "Method not allowed." });
}

function issueTokenPair(sub: string, email: string, clientId: string, scope: string) {
  const now = Math.floor(Date.now() / 1000);
  const accessToken = signToken("mcpat", {
    typ: "at",
    sub,
    email,
    clientId,
    scope,
    iat: now,
    exp: now + ACCESS_TOKEN_TTL_SEC,
  } satisfies SignedTokenPayload);

  const refreshToken = signToken("mcprt", {
    typ: "rt",
    sub,
    email,
    clientId,
    scope,
    iat: now,
    exp: now + REFRESH_TOKEN_TTL_SEC,
  } satisfies SignedTokenPayload);

  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: ACCESS_TOKEN_TTL_SEC,
    refresh_token: refreshToken,
    scope,
  };
}

/** Handles OAuth 2.1 `/api/oauth/token` (`authorization_code` with PKCE S256 & `refresh_token`). */
export async function handleTokenRequest(
  req: IncomingMessage,
  res: ServerResponse,
  preParsedBody?: unknown
): Promise<void> {
  if (req.method === "OPTIONS") {
    setCorsHeaders(res);
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "invalid_request", error_description: "Use POST for token endpoint." });
    return;
  }

  const body = await readBodyParams(req, preParsedBody);
  const grantType = String(body.grant_type ?? "");

  if (grantType === "authorization_code") {
    const code = String(body.code ?? "");
    const redirectUri = String(body.redirect_uri ?? "");
    const clientId = String(body.client_id ?? "");
    const codeVerifier = String(body.code_verifier ?? "");

    const payload = verifyToken<SignedAuthCodePayload>("mcpcode", code);
    if (!payload || payload.typ !== "code") {
      sendJson(res, 400, { error: "invalid_grant", error_description: "Authorization code is invalid or expired." });
      return;
    }
    if (clientId && clientId !== payload.clientId) {
      sendJson(res, 400, { error: "invalid_grant", error_description: "client_id does not match code." });
      return;
    }
    if (redirectUri !== payload.redirectUri) {
      sendJson(res, 400, { error: "invalid_grant", error_description: "redirect_uri does not match code." });
      return;
    }

    const computedChallenge = crypto
      .createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");
    if (!codeVerifier || !constantTimeEquals(computedChallenge, payload.codeChallenge)) {
      sendJson(res, 400, { error: "invalid_grant", error_description: "PKCE verification failed." });
      return;
    }

    const stillAdmin = await isAdminUserId(payload.sub).catch(() => false);
    if (!stillAdmin) {
      sendJson(res, 403, { error: "access_denied", error_description: "Admin access revoked." });
      return;
    }

    sendJson(res, 200, issueTokenPair(payload.sub, payload.email, payload.clientId, payload.scope));
    return;
  }

  if (grantType === "refresh_token") {
    const refreshToken = String(body.refresh_token ?? "");
    const clientId = String(body.client_id ?? "");

    const payload = verifyToken<SignedTokenPayload>("mcprt", refreshToken);
    if (!payload || payload.typ !== "rt") {
      sendJson(res, 400, { error: "invalid_grant", error_description: "Refresh token is invalid or expired." });
      return;
    }
    if (clientId && clientId !== payload.clientId) {
      sendJson(res, 400, { error: "invalid_grant", error_description: "client_id does not match token." });
      return;
    }

    const stillAdmin = await isAdminUserId(payload.sub).catch(() => false);
    if (!stillAdmin) {
      sendJson(res, 403, { error: "access_denied", error_description: "Admin access revoked." });
      return;
    }

    sendJson(res, 200, issueTokenPair(payload.sub, payload.email, payload.clientId, payload.scope));
    return;
  }

  sendJson(res, 400, { error: "unsupported_grant_type", error_description: "Supported: authorization_code, refresh_token." });
}

export type HttpAuthResult =
  | { ok: true; mode: "api_key" | "oauth"; userId?: string; email?: string }
  | { ok: false; error: string };

/** Authenticates HTTP MCP requests via `CMS_MCP_API_KEY` (Bearer / `x-api-key`) or OAuth access token. */
export async function authenticateHttpRequest(req: IncomingMessage): Promise<HttpAuthResult> {
  const authHeader = firstHeader(req, "authorization");
  const xApiKey = firstHeader(req, "x-api-key");

  let bearerToken = "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    bearerToken = authHeader.slice(7).trim();
  }

  const candidateKey = xApiKey || bearerToken;
  const { apiKey } = getMcpConfig();

  if (apiKey && candidateKey && constantTimeEquals(candidateKey, apiKey)) {
    return { ok: true, mode: "api_key" };
  }

  if (bearerToken && bearerToken.startsWith("mcpat_")) {
    const payload = verifyToken<SignedTokenPayload>("mcpat", bearerToken);
    if (payload && payload.typ === "at") {
      const stillAdmin = await isAdminUserId(payload.sub).catch(() => false);
      if (stillAdmin) {
        return {
          ok: true,
          mode: "oauth",
          userId: payload.sub,
          email: payload.email,
        };
      }
      return { ok: false, error: "Admin access has been revoked." };
    }
    return { ok: false, error: "Access token is invalid or expired." };
  }

  return {
    ok: false,
    error: "Missing or invalid credentials. Provide Authorization: Bearer <CMS_MCP_API_KEY>, x-api-key, or OAuth token.",
  };
}

export function sendUnauthorized(req: IncomingMessage, res: ServerResponse, mcpPath = "/mcp"): void {
  const origin = resolveOrigin(req);
  const resourceMetaPath =
    mcpPath === "/api/mcp"
      ? "/.well-known/oauth-protected-resource/api/mcp"
      : "/.well-known/oauth-protected-resource/mcp";
  setCorsHeaders(res);
  res.setHeader(
    "WWW-Authenticate",
    `Bearer realm="portfolio-cms-mcp", resource_metadata="${origin}${resourceMetaPath}", scope="cms:read cms:write"`
  );
  sendJson(res, 401, {
    jsonrpc: "2.0",
    error: {
      code: -32001,
      message: "Unauthorized: provide Bearer API key (CMS_MCP_API_KEY) or authenticate via OAuth 2.1.",
    },
    id: null,
  });
}
