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
  getMedia,
  getPost,
  getProject,
  getSiteSettings,
  listCaseStudies,
  listMedia,
  listPosts,
  listProjects,
  MEDIA_CONSTRAINTS,
  reorderProjects,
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

const projectCategorySchema = z
  .enum(["rust", "systems", "web", "ai"])
  .describe(
    "Category key: 'rust' (alias 'systems') maps to 'Systems & CLI' (includes Rust, C#, desktop apps, game server emulators, and CLIs), 'web' = 'Web & ERP', 'ai' = 'AI & Agents'."
  );

const deleteModeSchema = z
  .enum(["unpublish", "permanent"])
  .default("unpublish")
  .describe(
    "Deletion safety mode: defaults to 'unpublish' (soft-delete sets published=false). Set 'permanent' together with matching confirm_slug to hard-delete."
  );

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

const heroPatchSchema = z
  .object({
    name: z.string().optional(),
    lead: z.string().optional(),
    ctaLabel: z.string().optional(),
    ctaHref: z.string().optional(),
    cvLabel: z.string().optional(),
    cvUrl: z.string().optional(),
    availability: z.string().optional(),
    location: z.string().optional(),
  })
  .describe("Shallow-merged onto existing hero section; omitted keys and {} keep existing values.");

const aboutPatchSchema = z
  .object({
    heading: z.string().optional(),
    paragraphs: z.array(z.string()).optional(),
    documentedRange: z.string().optional(),
  })
  .describe(
    "Shallow-merged onto existing about section; providing paragraphs replaces the entire paragraphs array."
  );

const skillItemSchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  colorLight: z.string().optional(),
  colorDark: z.string().optional(),
  src: z.string().optional(),
  localSrc: z.string().optional(),
  localDarkSrc: z.string().optional(),
  monogram: z.string(),
});

const skillsPatchSchema = z
  .object({
    heading: z.string().optional(),
    lead: z.string().optional(),
    sections: z
      .array(
        z.object({
          category: z.string().min(1),
          items: z.array(skillItemSchema),
        })
      )
      .optional(),
  })
  .describe(
    "Shallow-merged onto existing skills section; providing sections replaces the entire sections array."
  );

const approachPatchSchema = z
  .object({
    heading: z.string().optional(),
    lead: z.string().optional(),
    habits: z
      .array(
        z.object({
          num: z.string().min(1),
          title: z.string().min(1),
          description: z.string().min(1),
        })
      )
      .optional(),
  })
  .describe(
    "Shallow-merged onto existing approach section; providing habits replaces the entire habits array."
  );

const contactPatchSchema = z
  .object({
    heading: z.string().optional(),
    sub: z.string().optional(),
    availability: z.string().optional(),
    location: z.string().optional(),
    links: z
      .array(
        z.object({
          label: z.string().min(1),
          handle: z.string(),
          href: z.string().min(1),
        })
      )
      .optional(),
  })
  .describe(
    "Shallow-merged onto existing contact section; providing links replaces the entire links array."
  );

const UPLOAD_CONSTRAINT_SUMMARY = `Uploads an image or PDF to the '${MEDIA_CONSTRAINTS.bucket}' Supabase bucket (max ${MEDIA_CONSTRAINTS.maxSizeMB} MB / ${MEDIA_CONSTRAINTS.maxBytes} bytes; allowed MIME types: ${MEDIA_CONSTRAINTS.allowedMimeTypes.join(", ")}) and returns publicUrl. Accepts base64 everywhere or local file_path in stdio mode.`;

/** Creates a configured McpServer instance with full CMS CRUD, media tools, and resources. */
export function createCmsMcpServer(options: CreateCmsMcpServerOptions): McpServer {
  const server = new McpServer({
    name: "portfolio-cms-mcp",
    version: "1.1.0",
  });

  server.registerResource(
    "cms-snapshot",
    "cms://snapshot",
    {
      title: "Portfolio CMS Snapshot",
      description:
        "Live overview counts and summaries across site_settings, projects, case_studies, and posts.",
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
        "Returns counts, category label mapping, media upload constraints, and summaries across site_settings, projects, case_studies, and blog posts.",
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
        "Shallow-merges top-level fields inside each specified section ('hero', 'about', 'skills', 'approach', 'contact') of site_settings ('main'). Omitted sections, omitted keys, and empty objects '{}' preserve existing values. Array fields inside a section (paragraphs, sections, habits, links) replace that array whole; fetch cms_get_site_settings first before editing array elements.",
      inputSchema: {
        hero: heroPatchSchema.optional(),
        about: aboutPatchSchema.optional(),
        skills: skillsPatchSchema.optional(),
        approach: approachPatchSchema.optional(),
        contact: contactPatchSchema.optional(),
      },
      annotations: { idempotentHint: true },
    },
    wrapTool(async (args) => updateSiteSettings(args))
  );

  server.registerTool(
    "cms_list_projects",
    {
      title: "List Projects",
      description:
        "Lists portfolio projects ordered by sort_order. Note: category 'rust' (or alias 'systems') represents the 'Systems & CLI' filter (Rust, C#, desktop apps, emulators, and CLIs).",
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
      title: "Create or Patch Project",
      description:
        "Creates a new project OR partially updates (PATCH) top-level fields of an existing project matched by id or slug. On existing records, omitted fields stay intact and nullable fields accept null to clear. Note: array fields (tags) replace the entire array when provided (fetch current record first to edit elements). Creating a new project requires name, description, year, and category.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().optional(),
        name: z.string().min(1).optional(),
        description: z.string().min(1).optional(),
        tags: z.array(z.string()).optional(),
        status: z.string().optional(),
        year: z.string().min(1).optional(),
        category: projectCategorySchema.optional(),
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
    "cms_reorder_projects",
    {
      title: "Reorder Projects",
      description:
        "Bulk-updates sort_order for projects in a single call based on ordered_slugs (start_at defaults to 1). Any existing projects omitted from ordered_slugs are automatically shifted after the listed items (starting at start_at + ordered_slugs.length) in their current relative order to prevent sort_order collisions.",
      inputSchema: {
        ordered_slugs: z.array(z.string().min(1)).min(1),
        start_at: z.number().int().min(0).default(1),
      },
      annotations: { idempotentHint: true },
    },
    wrapTool(async ({ ordered_slugs, start_at }) => reorderProjects(ordered_slugs, start_at))
  );

  server.registerTool(
    "cms_delete_project",
    {
      title: "Unpublish or Delete Project",
      description:
        "Safely hides a project by setting published=false (mode='unpublish', default), or permanently removes it when mode='permanent' and confirm_slug matches the project's slug.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().min(1).optional(),
        mode: deleteModeSchema,
        confirm_slug: z
          .string()
          .optional()
          .describe("Required when mode='permanent'; must exactly match the project's slug."),
      },
      annotations: { destructiveHint: true },
    },
    wrapTool(async ({ id, slug, mode, confirm_slug }) =>
      deleteProject({ id, slug, mode, confirmSlug: confirm_slug })
    )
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
      title: "Create or Patch Case Study",
      description:
        "Creates a new case study OR partially updates (PATCH) top-level fields of an existing case study by slug. On existing records, omitted top-level fields stay intact. Note: array fields (stack, images, showcases, links) replace the entire array when provided (fetch cms_get_case_study first and send the complete array when editing nested items or descriptions). Creating a new case study requires name, eyebrow, year, summary, role, challenge, approach, and outcome.",
      inputSchema: {
        slug: z.string().min(1),
        name: z.string().min(1).optional(),
        eyebrow: z.string().min(1).optional(),
        year: z.string().min(1).optional(),
        summary: z.string().min(1).optional(),
        role: z.string().min(1).optional(),
        stack: z.array(z.string()).optional(),
        challenge: z.string().min(1).optional(),
        approach: z.string().min(1).optional(),
        outcome: z.string().min(1).optional(),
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
      title: "Unpublish or Delete Case Study",
      description:
        "Safely hides a case study by setting published=false (mode='unpublish', default), or permanently deletes it when mode='permanent' and confirm_slug matches slug.",
      inputSchema: {
        slug: z.string().min(1),
        mode: deleteModeSchema,
        confirm_slug: z
          .string()
          .optional()
          .describe("Required when mode='permanent'; must exactly match slug."),
      },
      annotations: { destructiveHint: true },
    },
    wrapTool(async ({ slug, mode, confirm_slug }) =>
      deleteCaseStudy(slug, { mode, confirmSlug: confirm_slug })
    )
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
      title: "Create or Patch Blog Post",
      description:
        "Creates a new blog post OR partially updates (PATCH) top-level fields of an existing post matched by id or slug. On existing records, omitted fields remain unchanged. Note: array fields (tags, cover_images) replace the entire array when provided (fetch cms_get_post first to edit elements); updating cover_images also syncs primary cover_image/cover_alt unless overridden. Creating a new post requires title and content_md.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().optional(),
        title: z.string().min(1).optional(),
        excerpt: z.string().optional(),
        content_md: z.string().optional(),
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
      title: "Unpublish or Delete Blog Post",
      description:
        "Safely hides a blog post by setting published=false (mode='unpublish', default), or permanently deletes it when mode='permanent' and confirm_slug matches the post's slug.",
      inputSchema: {
        id: z.string().uuid().optional(),
        slug: z.string().min(1).optional(),
        mode: deleteModeSchema,
        confirm_slug: z
          .string()
          .optional()
          .describe("Required when mode='permanent'; must exactly match the post's slug."),
      },
      annotations: { destructiveHint: true },
    },
    wrapTool(async ({ id, slug, mode, confirm_slug }) =>
      deletePost({ id, slug, mode, confirmSlug: confirm_slug })
    )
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
    "cms_get_media",
    {
      title: "Get Media Metadata & Constraints",
      description:
        "Returns upload constraints (15 MB max size and allowed MIME types) plus metadata and publicUrl for an object path in 'portfolio-media' if path is given.",
      inputSchema: {
        path: z
          .string()
          .optional()
          .describe("Optional bucket-relative object path (e.g. 'case-studies/selena-port/shot.png')."),
      },
      annotations: { readOnlyHint: true },
    },
    wrapTool(async ({ path: objectPath }) => getMedia(objectPath))
  );

  server.registerTool(
    "cms_upload_media",
    {
      title: "Upload Storage Media",
      description: UPLOAD_CONSTRAINT_SUMMARY,
      inputSchema: {
        filename: z.string().min(1).describe("Target filename with extension (e.g. 'cover.webp')."),
        base64: z
          .string()
          .optional()
          .describe(
            `Base64 file bytes (raw or data URL). Max decoded size: ${MEDIA_CONSTRAINTS.maxSizeMB} MB (${MEDIA_CONSTRAINTS.maxBytes} bytes). Allowed MIME types: ${MEDIA_CONSTRAINTS.allowedMimeTypes.join(", ")}.`
          ),
        file_path: z
          .string()
          .optional()
          .describe("Local filesystem path (allowed ONLY in local stdio mode; disabled over HTTP)."),
        content_type: z
          .string()
          .optional()
          .describe(
            `Optional explicit MIME type; inferred from filename extension when omitted. Allowed: ${MEDIA_CONSTRAINTS.allowedMimeTypes.join(", ")}.`
          ),
        folder: z
          .string()
          .optional()
          .describe("Bucket folder prefix (e.g. 'case-studies/selena-port' or 'blog/my-post')."),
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
      description:
        "Permanently deletes a file from the 'portfolio-media' Supabase Storage bucket. Requires confirm_path to match path.",
      inputSchema: {
        path: z.string().min(1),
        confirm_path: z
          .string()
          .min(1)
          .describe("Must match 'path' exactly to confirm permanent storage deletion."),
      },
      annotations: { destructiveHint: true },
    },
    wrapTool(async ({ path: objectPath, confirm_path }) => deleteMedia(objectPath, confirm_path))
  );

  return server;
}
