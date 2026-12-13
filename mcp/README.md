# Portfolio CMS MCP Adapter

MCP server for managing Heryana Romansyah P.'s Supabase Portfolio CMS (`site_settings`, `projects`, `case_studies`, `posts`, and `portfolio-media` storage bucket) over both local `stdio` and Streamable HTTP (local Node HTTP or Vercel Serverless `/mcp` / `/api/mcp`).

## Environment Variables

Set these in `.env.local` for local runs and in Vercel Project Settings -> Environment Variables for remote deployment (never expose `SUPABASE_SERVICE_ROLE_KEY`, `CMS_MCP_API_KEY`, or `CMS_MCP_OAUTH_SECRET` with a `VITE_` prefix):

- `SUPABASE_URL` (falls back to `VITE_SUPABASE_URL` locally)
- `SUPABASE_ANON_KEY` (falls back to `VITE_SUPABASE_ANON_KEY` locally; required for OAuth admin login)
- `SUPABASE_SERVICE_ROLE_KEY` (required for CMS reads/writes and `admin_users` checks)
- `CMS_MCP_API_KEY` (secret Bearer / `x-api-key` token for direct HTTP auth)
- `CMS_MCP_OAUTH_SECRET` (secret used to sign OAuth 2.1 tokens; falls back to `CMS_MCP_API_KEY` if omitted)
- `CMS_MCP_HOST` (optional local HTTP bind host, default `127.0.0.1`)
- `CMS_MCP_PORT` (optional local HTTP port, default `3333`)
- `CMS_MCP_PUBLIC_URL` (optional canonical origin override when behind a reverse proxy)

## Build

```bash
npm run mcp:build
npm run mcp:typecheck
```

## 1. Local `stdio` Mode (Claude Desktop, Cursor, Antigravity, Codex)

```json
{
  "mcpServers": {
    "portfolio-cms": {
      "command": "node",
      "args": ["C:/Users/Caya/Desktop/Project/portfolio/mcp/dist/cli.js", "--stdio"]
    }
  }
}
```

It loads `.env.local` automatically from the repository root and supports local `file_path` uploads as well as `base64` uploads in `cms_upload_media`.

## 2. Streamable HTTP Mode (Local or Vercel)

Run locally:

```bash
npm run mcp:http
# Listening at http://127.0.0.1:3333/mcp
```

Or deploy on Vercel and connect to `https://<your-domain>/mcp` (or `/api/mcp`).

### Option A: Direct Bearer API Key (clients that accept custom headers)

```json
{
  "mcpServers": {
    "portfolio-cms-remote": {
      "url": "https://<your-domain>/mcp",
      "headers": {
        "Authorization": "Bearer <CMS_MCP_API_KEY>"
      }
    }
  }
}
```

`x-api-key: <CMS_MCP_API_KEY>` is also accepted.

### Option B: OAuth 2.1 + PKCE (platforms that require interactive OAuth)

Connect to `https://<your-domain>/mcp` without static headers. The server exposes:

- `/.well-known/oauth-protected-resource` (RFC 9728)
- `/.well-known/oauth-authorization-server` (RFC 8414)
- `/api/oauth/register` (RFC 7591 Dynamic Client Registration)
- `/api/oauth/authorize` (CMS admin email/password sign-in verified via Supabase Auth + `public.admin_users`)
- `/api/oauth/token` (`authorization_code` with `S256` PKCE + `refresh_token`)

## Available Tools (18)

- **Overview**: `cms_get_snapshot`
- **Site Settings**: `cms_get_site_settings`, `cms_update_site_settings`
- **Projects**: `cms_list_projects`, `cms_get_project`, `cms_upsert_project`, `cms_delete_project`
- **Case Studies**: `cms_list_case_studies`, `cms_get_case_study`, `cms_upsert_case_study`, `cms_delete_case_study`
- **Blog Posts**: `cms_list_posts`, `cms_get_post`, `cms_upsert_post`, `cms_delete_post`
- **Storage Media**: `cms_list_media`, `cms_upload_media`, `cms_delete_media`

## Resources (2)

- `cms://snapshot`
- `cms://site-settings`
