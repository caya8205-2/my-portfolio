import fs from "node:fs/promises";
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  deleteCaseStudy,
  deleteMedia,
  deletePost,
  deleteProject,
  getCaseStudy,
  getCmsSnapshot,
  getPost,
  getProject,
  getSiteSettings,
  listCaseStudies,
  listMedia,
  listPosts,
  listProjects,
  updateSiteSettings,
  uploadMedia,
  upsertCaseStudy,
  upsertPost,
  upsertProject,
} from "./supabase-admin.js";

export interface CreateCmsMcpServerOptions {
  allowLocalFileUpload: boolean;
  authMode: "stdio" | "api_key" | "oauth";
  userEmail?: string;
}

type ToolTextResult = {
  content: { type: "text"; text: string }[];
  isError?: boolean;
};

function okJson(payload: unknown): ToolTextResult {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

function errText(error: unknown): ToolTextResult {
  const message = error instanceof Error ? error.message : String(error);
  return {
    content: [{ type: "text", text: JSON.stringify({ error: message }, null, 2) }],
    isError: true,
  };
}

function wrapTool<TArgs>(handler: (args: TArgs) => Promise<unknown>) {
  return async (args: TArgs): Promise<ToolTextResult> => {
    try {
      const result = await handler(args);
      return okJson(result);
    } catch (error) {
      return errText(error);
    }
  };
}

const projectCategorySchema = z.enum(["rust", "web", "ai"]);

const caseStudyImageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().default(""),
  caption: z.string().optional().default(""),
});

const caseStudyShowcaseSchema = z.object({
  title: z.string().min(1),
  description: z.string(),
  images: z.array(
    z.object({
      src: z.string().min(1),
      alt: z.string().default(""),
    })
  ),
  featured: z.boolean().optional(),
});

const caseStudyLinkSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
});

const blogCoverImageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().default(""),
  caption: z.string().optional(),
});

/** Creates a configured McpServer instance with full CMS CRUD, media tools, and resources. */
export function createCmsMcpServer(options: CreateCmsMcpServerOptions): McpServer {
  const server = new McpServer({
    name: "portfolio-cms-mcp",
    version: "1.0.0",
  });

  server.registerResource(
    "cms-snapshot",
    "cms://snapshot",
    {
      title: "Portfolio CMS Snapshot",
      description: "Live overview counts and summaries across site_settings, projects, case_studies, and posts.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "cms://snapshot",
          mimeType: "application/json",
          text: JSON.stringify(await getCmsSnapshot(), null, 2),
        },
      ],
    })
  );

  server.registerResource(
    "cms-site-settings",
    "cms://site-settings",
    {
      title: "Portfolio Site Settings",
      description: "Hero, About, Skills, Approach, and Contact sections from site_settings.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "cms://site-settings",
          mimeType: "application/json",
          text: JSON.stringify(await getSiteSettings(), null, 2),
        },
      ],
    })
  );

  server.registerTool(
    "cms_get_snapshot",
    {
      title: "Get CMS Snapshot",
      description:
        "Returns counts and summaries across site_settings, projects, case_studies, and blog posts.",
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        const snapshot = await getCmsSnapshot();
        return okJson({
          authMode: options.authMode,
          ...(options.userEmail ? { authenticatedAs: options.userEmail } : {}),
          ...snapshot,
        });
      } catch (error) {
        return errText(error);
      }
    }
  );

  server.registerTool(
    "cms_get_site_settings",
    {
      title: "Get Site Settings",
      description:
        "Fetches the single 'main' site_settings document (hero, about, skills, approach, contact).",
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        return okJson(await getSiteSettings());
      } catch (error) {
        return errText(error);
      }
    }
  );

  server.registerTool(
    "cms_update_site_settings",
    {
      title: "Update Site Settings",
      description:
        "Updates one or more top-level sections of site_settings ('main'): hero, about, skills, approach, contact. Unspecified sections are preserved.",
      inputSchema: {
        hero: z.record(z.string(), z.unknown()).optional(),
        about: z.record(z.string(), z.unknown()).optional(),
        skills: z.record(z.string(), z.unknown()).optional(),
        approach: z.record(z.string(), z.unknown()).optional(),
        contact: z.record(z.string(), z.unknown()).optional(),
      },
      annotations: { idempotentHint: true },
    },
    wrapTool(async (args) => updateSiteSettings(args))
  );

  server.registerTool(
    "cms_list_projects",
    {
      title: "List Projects",
      description: "Lists portfolio projects ordered by sort_order, with optional filters.",
      inputSchema: {
        category: projectCategorySchema.optional(),
        featured: z.boolean().optional(),
        published: z.boolean().optional(),
        search: z.string().optional(),
      },
      annotations: { readOnlyHint: true },
    },
    wrapTool(async (args) => listProjects(args))
  );

  server.registerTool(
    "cms_get_project",
    {
      title: "Get Project",
      description: "Gets a single project by id or slug.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().min(1).optional(),
      },
      annotations: { readOnlyHint: true },
    },
    wrapTool(async (args) => {
      const project = await getProject(args);
      if (!project) {
        throw new Error(`Project not found (${args.id ? `id=${args.id}` : `slug=${args.slug}`}).`);
      }
      return project;
    })
  );

  server.registerTool(
    "cms_upsert_project",
    {
      title: "Create or Update Project",
      description:
        "Creates a new project or updates an existing project matched by id or slug.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().optional(),
        name: z.string().min(1),
        description: z.string().min(1),
        tags: z.array(z.string()).optional(),
        status: z.string().optional(),
        year: z.string().min(1),
        category: projectCategorySchema,
        image: z.string().nullable().optional(),
        image_alt: z.string().nullable().optional(),
        website_url: z.string().nullable().optional(),
        github_url: z.string().nullable().optional(),
        case_study_slug: z.string().nullable().optional(),
        featured: z.boolean().optional(),
        featured_summary: z.string().nullable().optional(),
        sort_order: z.number().int().optional(),
        published: z.boolean().optional(),
      },
      annotations: { idempotentHint: true },
    },
    wrapTool(async (args) => upsertProject(args))
  );

  server.registerTool(
    "cms_delete_project",
    {
      title: "Delete Project",
      description: "Deletes a project permanently by id or slug.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().min(1).optional(),
      },
      annotations: { destructiveHint: true },
    },
    wrapTool(async (args) => deleteProject(args))
  );

  server.registerTool(
    "cms_list_case_studies",
    {
      title: "List Case Studies",
      description: "Lists all project case studies, optionally filtered by published state.",
      inputSchema: {
        published: z.boolean().optional(),
      },
      annotations: { readOnlyHint: true },
    },
    wrapTool(async (args) => listCaseStudies(args))
  );

  server.registerTool(
    "cms_get_case_study",
    {
      title: "Get Case Study",
      description: "Gets a single case study by slug.",
      inputSchema: {
        slug: z.string().min(1),
      },
      annotations: { readOnlyHint: true },
    },
    wrapTool(async ({ slug }) => {
      const study = await getCaseStudy(slug);
      if (!study) throw new Error(`Case study '${slug}' was not found.`);
      return study;
    })
  );

  server.registerTool(
    "cms_upsert_case_study",
    {
      title: "Create or Update Case Study",
      description:
        "Creates or updates a case study by slug, supporting standard gallery images and showcase groups.",
      inputSchema: {
        slug: z.string().min(1),
        name: z.string().min(1),
        eyebrow: z.string().min(1),
        year: z.string().min(1),
        summary: z.string().min(1),
        role: z.string().min(1),
        stack: z.array(z.string()).optional(),
        challenge: z.string().min(1),
        approach: z.string().min(1),
        outcome: z.string().min(1),
        images: z.array(caseStudyImageSchema).optional(),
        showcases: z.array(caseStudyShowcaseSchema).optional(),
        links: z.array(caseStudyLinkSchema).optional(),
        published: z.boolean().optional(),
      },
      annotations: { idempotentHint: true },
    },
    wrapTool(async (args) => upsertCaseStudy(args))
  );

  server.registerTool(
    "cms_delete_case_study",
    {
      title: "Delete Case Study",
      description: "Deletes a case study permanently by slug.",
      inputSchema: {
        slug: z.string().min(1),
      },
      annotations: { destructiveHint: true },
    },
    wrapTool(async ({ slug }) => deleteCaseStudy(slug))
  );

  server.registerTool(
    "cms_list_posts",
    {
      title: "List Blog Posts",
      description: "Lists blog posts newest-first with optional published, tag, and search filters.",
      inputSchema: {
        published: z.boolean().optional(),
        tag: z.string().optional(),
        search: z.string().optional(),
      },
      annotations: { readOnlyHint: true },
    },
    wrapTool(async (args) => listPosts(args))
  );

  server.registerTool(
    "cms_get_post",
    {
      title: "Get Blog Post",
      description: "Gets a single blog post by id or slug.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().min(1).optional(),
      },
      annotations: { readOnlyHint: true },
    },
    wrapTool(async (args) => {
      const post = await getPost(args);
      if (!post) {
        throw new Error(`Blog post not found (${args.id ? `id=${args.id}` : `slug=${args.slug}`}).`);
      }
      return post;
    })
  );

  server.registerTool(
    "cms_upsert_post",
    {
      title: "Create or Update Blog Post",
      description:
        "Creates or updates a blog post by id or slug, supporting markdown body and multi-image cover_images.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().optional(),
        title: z.string().min(1),
        excerpt: z.string().optional(),
        content_md: z.string(),
        cover_image: z.string().nullable().optional(),
        cover_alt: z.string().nullable().optional(),
        cover_images: z.array(blogCoverImageSchema).optional(),
        tags: z.array(z.string()).optional(),
        published: z.boolean().optional(),
        published_at: z.string().nullable().optional(),
      },
      annotations: { idempotentHint: true },
    },
    wrapTool(async (args) => upsertPost(args))
  );

  server.registerTool(
    "cms_delete_post",
    {
      title: "Delete Blog Post",
      description: "Deletes a blog post permanently by id or slug.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().min(1).optional(),
      },
      annotations: { destructiveHint: true },
    },
    wrapTool(async (args) => deletePost(args))
  );

  server.registerTool(
    "cms_list_media",
    {
      title: "List Storage Media",
      description:
        "Lists files and folders inside the Supabase 'portfolio-media' storage bucket.",
      inputSchema: {
        folder: z.string().optional(),
      },
      annotations: { readOnlyHint: true },
    },
    wrapTool(async ({ folder }) => listMedia(folder))
  );

  server.registerTool(
    "cms_upload_media",
    {
      title: "Upload Storage Media",
      description:
        "Uploads an image or PDF to the Supabase 'portfolio-media' bucket and returns its publicUrl. Accepts base64 content (or local file_path in stdio mode).",
      inputSchema: {
        filename: z.string().min(1),
        base64: z.string().optional(),
        file_path: z.string().optional(),
        content_type: z.string().optional(),
        folder: z.string().optional(),
      },
    },
    wrapTool(async (args) => {
      let buffer: Buffer;
      let resolvedName = args.filename;

      if (args.base64) {
        const stripped = args.base64.includes(";base64,")
          ? args.base64.slice(args.base64.indexOf(";base64,") + 8)
          : args.base64;
        buffer = Buffer.from(stripped.trim(), "base64");
      } else if (args.file_path) {
        if (!options.allowLocalFileUpload) {
          throw new Error(
            "Local file_path uploads are disabled in remote HTTP mode. Pass base64 file content instead."
          );
        }
        const resolvedPath = path.resolve(args.file_path);
        buffer = await fs.readFile(resolvedPath);
        if (!resolvedName.trim()) {
          resolvedName = path.basename(resolvedPath);
        }
      } else {
        throw new Error("Provide either 'base64' content (all modes) or 'file_path' (stdio mode).");
      }

      return uploadMedia({
        buffer,
        filename: resolvedName,
        contentType: args.content_type,
        folder: args.folder,
      });
    })
  );

  server.registerTool(
    "cms_delete_media",
    {
      title: "Delete Storage Media",
      description: "Deletes a file from the 'portfolio-media' Supabase Storage bucket by relative path.",
      inputSchema: {
        path: z.string().min(1),
      },
      annotations: { destructiveHint: true },
    },
    wrapTool(async ({ path: objectPath }) => deleteMedia(objectPath))
  );

  return server;
}
