import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { getMcpConfig } from "./env.js";

const STORAGE_BUCKET = "portfolio-media";
const MAX_MEDIA_BYTES = 15 * 1024 * 1024;
const ADMIN_CACHE_TTL_MS = 30_000;

const ALLOWED_MEDIA_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/avif",
  "application/pdf",
]);

export const MEDIA_CONSTRAINTS = {
  bucket: STORAGE_BUCKET,
  maxBytes: MAX_MEDIA_BYTES,
  maxSizeMB: 15,
  allowedMimeTypes: Array.from(ALLOWED_MEDIA_TYPES),
} as const;

export type ProjectCategory = "rust" | "web" | "ai";
export type ProjectCategoryInput = ProjectCategory | "systems";
export type DeleteMode = "unpublish" | "permanent";

export const PROJECT_CATEGORY_LABELS: Record<ProjectCategory, string> = {
  rust: "Systems & CLI (Rust, C#, desktop, emulators, CLIs)",
  web: "Web & ERP",
  ai: "AI & Agents",
};

export function normalizeProjectCategory(input: ProjectCategoryInput): ProjectCategory {
  return input === "systems" ? "rust" : input;
}

const EXT_TO_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
};

let serviceClient: SupabaseClient | null = null;
const adminCache = new Map<string, { allowed: boolean; expiresAt: number }>();

function getServiceClient(): SupabaseClient {
  if (serviceClient) return serviceClient;

  const { supabaseUrl, supabaseServiceRoleKey } = getMcpConfig();
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error(
      "Supabase admin credentials are missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  serviceClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return serviceClient;
}

/** Converts arbitrary titles into URL-safe lowercase hyphenated slugs. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function cleanNullableString(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function normalizeObjectPath(rawPath: string): string {
  const cleaned = rawPath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("..")) {
    throw new Error("Invalid media object path.");
  }
  return cleaned;
}

/** Verifies Supabase Auth email/password credentials and checks `public.admin_users`. */
export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<{ userId: string; email: string } | null> {
  const { supabaseUrl, supabaseAnonKey } = getMcpConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Supabase Auth credentials are missing. Set SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_ANON_KEY (or VITE_SUPABASE_ANON_KEY)."
    );
  }

  const ephemeralAuthClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await ephemeralAuthClient.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error || !data.user) return null;

  const adminAllowed = await isAdminUserId(data.user.id);
  if (!adminAllowed) return null;

  return {
    userId: data.user.id,
    email: data.user.email ?? email.trim(),
  };
}

/** Checks whether a Supabase user UUID exists in `public.admin_users`. */
export async function isAdminUserId(userId: string): Promise<boolean> {
  if (!userId) return false;

  const now = Date.now();
  const cached = adminCache.get(userId);
  if (cached && cached.expiresAt > now) {
    return cached.allowed;
  }

  const client = getServiceClient();
  const { data, error } = await client
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed checking admin membership: ${error.message}`);
  }

  const allowed = Boolean(data?.user_id);
  adminCache.set(userId, { allowed, expiresAt: now + ADMIN_CACHE_TTL_MS });
  return allowed;
}

export async function getSiteSettings() {
  const client = getServiceClient();
  const { data, error } = await client
    .from("site_settings")
    .select("*")
    .eq("id", "main")
    .maybeSingle();

  if (error) throw new Error(`Failed loading site_settings: ${error.message}`);
  if (!data) throw new Error("site_settings row 'main' does not exist.");
  return data;
}

export interface SiteSettingsPatch {
  hero?: Record<string, unknown>;
  about?: Record<string, unknown>;
  skills?: Record<string, unknown>;
  approach?: Record<string, unknown>;
  contact?: Record<string, unknown>;
}

export async function updateSiteSettings(patch: SiteSettingsPatch) {
  const client = getServiceClient();
  const { data: existing, error: fetchError } = await client
    .from("site_settings")
    .select("*")
    .eq("id", "main")
    .maybeSingle();

  if (fetchError) throw new Error(`Failed reading existing site_settings: ${fetchError.message}`);
  if (!existing && (!patch.hero || !patch.about || !patch.skills || !patch.approach || !patch.contact)) {
    throw new Error(
      "site_settings 'main' row does not exist yet; provide all 5 sections (hero, about, skills, approach, contact)."
    );
  }

  const mergeSection = (key: keyof SiteSettingsPatch) => {
    const base = (existing?.[key] as Record<string, unknown> | undefined) ?? {};
    const next = patch[key];
    return next ? { ...base, ...next } : base;
  };

  const payload = {
    id: "main",
    hero: mergeSection("hero"),
    about: mergeSection("about"),
    skills: mergeSection("skills"),
    approach: mergeSection("approach"),
    contact: mergeSection("contact"),
  };

  const { data, error } = await client
    .from("site_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error) throw new Error(`Failed updating site_settings: ${error.message}`);
  return data;
}

export async function listProjects(filters?: {
  category?: ProjectCategoryInput;
  featured?: boolean;
  published?: boolean;
  search?: string;
}) {
  const client = getServiceClient();
  let query = client.from("projects").select("*").order("sort_order", { ascending: true });

  if (filters?.category) {
    query = query.eq("category", normalizeProjectCategory(filters.category));
  }
  if (typeof filters?.featured === "boolean") query = query.eq("featured", filters.featured);
  if (typeof filters?.published === "boolean") query = query.eq("published", filters.published);

  const { data, error } = await query;
  if (error) throw new Error(`Failed listing projects: ${error.message}`);

  const term = filters?.search?.trim().toLowerCase();
  if (!term) return data ?? [];

  return (data ?? []).filter(
    (row) =>
      String(row.name ?? "").toLowerCase().includes(term) ||
      String(row.slug ?? "").toLowerCase().includes(term) ||
      String(row.description ?? "").toLowerCase().includes(term)
  );
}

export async function getProject(lookup: { id?: string; slug?: string }) {
  const client = getServiceClient();
  if (!lookup.id && !lookup.slug) {
    throw new Error("Provide either 'id' or 'slug' to fetch a project.");
  }

  let query = client.from("projects").select("*");
  query = lookup.id ? query.eq("id", lookup.id) : query.eq("slug", slugify(lookup.slug!));

  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(`Failed loading project: ${error.message}`);
  return data;
}

export interface UpsertProjectInput {
  id?: string;
  slug?: string;
  name?: string;
  description?: string;
  tags?: string[];
  status?: string;
  year?: string;
  category?: ProjectCategoryInput;
  image?: string | null;
  image_alt?: string | null;
  website_url?: string | null;
  github_url?: string | null;
  case_study_slug?: string | null;
  featured?: boolean;
  featured_summary?: string | null;
  sort_order?: number;
  published?: boolean;
}

async function findExistingProject(id?: string, slug?: string, name?: string) {
  if (id) {
    const byId = await getProject({ id });
    if (byId) return byId;
  }
  const candidateSlug = slug ? slugify(slug) : name ? slugify(name) : "";
  if (candidateSlug) {
    return getProject({ slug: candidateSlug });
  }
  return null;
}

export async function upsertProject(input: UpsertProjectInput) {
  const client = getServiceClient();
  const existing = await findExistingProject(input.id, input.slug, input.name);

  if (existing) {
    const patch: Record<string, unknown> = {};
    if (input.slug !== undefined) {
      const normalized = slugify(input.slug);
      if (!normalized) throw new Error("Project slug cannot be empty.");
      patch.slug = normalized;
    }
    if (input.name !== undefined) {
      const trimmed = input.name.trim();
      if (!trimmed) throw new Error("Project name cannot be empty.");
      patch.name = trimmed;
    }
    if (input.description !== undefined) patch.description = input.description.trim();
    if (input.tags !== undefined) patch.tags = input.tags;
    if (input.status !== undefined) patch.status = input.status.trim() || "Personal";
    if (input.year !== undefined) patch.year = input.year.trim();
    if (input.category !== undefined) patch.category = normalizeProjectCategory(input.category);
    if (input.image !== undefined) patch.image = cleanNullableString(input.image);
    if (input.image_alt !== undefined) patch.image_alt = cleanNullableString(input.image_alt);
    if (input.website_url !== undefined) patch.website_url = cleanNullableString(input.website_url);
    if (input.github_url !== undefined) patch.github_url = cleanNullableString(input.github_url);
    if (input.case_study_slug !== undefined) {
      patch.case_study_slug = cleanNullableString(input.case_study_slug);
    }
    if (input.featured !== undefined) patch.featured = input.featured;
    if (input.featured_summary !== undefined) {
      patch.featured_summary = cleanNullableString(input.featured_summary);
    }
    if (input.sort_order !== undefined) patch.sort_order = input.sort_order;
    if (input.published !== undefined) patch.published = input.published;

    if (Object.keys(patch).length === 0) {
      return existing;
    }

    const { data, error } = await client
      .from("projects")
      .update(patch)
      .eq("id", existing.id)
      .select("*")
      .single();

    if (error) throw new Error(`Failed updating project: ${error.message}`);
    return data;
  }

  if (!input.name?.trim() || !input.description?.trim() || !input.year?.trim() || !input.category) {
    throw new Error(
      "Creating a new project requires name, description, year, and category ('rust' | 'systems' | 'web' | 'ai')."
    );
  }

  const normalizedSlug = slugify(input.slug?.trim() || input.name);
  if (!normalizedSlug) {
    throw new Error("Project slug cannot be empty.");
  }

  const payload = {
    ...(input.id ? { id: input.id } : {}),
    slug: normalizedSlug,
    name: input.name.trim(),
    description: input.description.trim(),
    tags: input.tags ?? [],
    status: input.status?.trim() || "Personal",
    year: input.year.trim(),
    category: normalizeProjectCategory(input.category),
    image: cleanNullableString(input.image) ?? null,
    image_alt: cleanNullableString(input.image_alt) ?? null,
    website_url: cleanNullableString(input.website_url) ?? null,
    github_url: cleanNullableString(input.github_url) ?? null,
    case_study_slug: cleanNullableString(input.case_study_slug) ?? null,
    featured: input.featured ?? false,
    featured_summary: cleanNullableString(input.featured_summary) ?? null,
    sort_order: input.sort_order ?? 0,
    published: input.published ?? true,
  };

  const { data, error } = await client.from("projects").insert(payload).select("*").single();
  if (error) throw new Error(`Failed creating project: ${error.message}`);
  return data;
}

export async function reorderProjects(orderedSlugs: string[], startAt = 1) {
  const normalized = orderedSlugs.map((raw) => slugify(raw)).filter(Boolean);
  if (normalized.length === 0) {
    throw new Error("ordered_slugs must contain at least one valid project slug.");
  }

  const unique = new Set(normalized);
  if (unique.size !== normalized.length) {
    throw new Error("ordered_slugs contains duplicate project slugs.");
  }

  const client = getServiceClient();
  const { data: allRows, error: fetchError } = await client
    .from("projects")
    .select("id, slug, name, sort_order")
    .order("sort_order", { ascending: true })
    .order("slug", { ascending: true });

  if (fetchError) throw new Error(`Failed loading projects for reorder: ${fetchError.message}`);

  const allSlugs = (allRows ?? []).map((row) => String(row.slug));
  const foundSet = new Set(allSlugs);
  const missing = normalized.filter((slug) => !foundSet.has(slug));
  if (missing.length > 0) {
    throw new Error(`Unknown project slug(s): ${missing.join(", ")}`);
  }

  // Append any unlisted projects right after ordered_slugs so partial arrays never collide.
  const unlisted = allSlugs.filter((slug) => !unique.has(slug));
  const fullSequence = [...normalized, ...unlisted];

  const updates = await Promise.all(
    fullSequence.map(async (slug, idx) => {
      const nextOrder = startAt + idx;
      const { data, error } = await client
        .from("projects")
        .update({ sort_order: nextOrder })
        .eq("slug", slug)
        .select("id, slug, name, sort_order")
        .single();
      if (error) throw new Error(`Failed updating sort_order for '${slug}': ${error.message}`);
      return data;
    })
  );

  return {
    startAt,
    requestedCount: normalized.length,
    totalProjects: updates.length,
    projects: updates.sort((a, b) => Number(a.sort_order) - Number(b.sort_order)),
  };
}

export async function deleteProject(lookup: {
  id?: string;
  slug?: string;
  mode?: DeleteMode;
  confirmSlug?: string;
}) {
  const client = getServiceClient();
  const existing = await getProject(lookup);
  if (!existing) {
    throw new Error(
      `No project matched ${lookup.id ? `id=${lookup.id}` : `slug=${lookup.slug}`}.`
    );
  }

  const mode = lookup.mode ?? "unpublish";
  if (mode === "unpublish") {
    const { data, error } = await client
      .from("projects")
      .update({ published: false })
      .eq("id", existing.id)
      .select("id, slug, name, published")
      .single();
    if (error) throw new Error(`Failed unpublishing project: ${error.message}`);
    return { mode: "unpublish", unpublished: true, project: data };
  }

  if (!lookup.confirmSlug || slugify(lookup.confirmSlug) !== existing.slug) {
    throw new Error(
      `Permanent delete aborted: pass confirm_slug='${existing.slug}' to confirm deleting project '${existing.slug}'.`
    );
  }

  const { data, error } = await client
    .from("projects")
    .delete()
    .eq("id", existing.id)
    .select("id, slug, name")
    .single();

  if (error) throw new Error(`Failed deleting project: ${error.message}`);
  return { mode: "permanent", deleted: true, project: data };
}

export async function listCaseStudies(filters?: { published?: boolean }) {
  const client = getServiceClient();
  let query = client.from("case_studies").select("*").order("slug", { ascending: true });
  if (typeof filters?.published === "boolean") {
    query = query.eq("published", filters.published);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Failed listing case_studies: ${error.message}`);
  return data ?? [];
}

export async function getCaseStudy(slug: string) {
  const client = getServiceClient();
  const { data, error } = await client
    .from("case_studies")
    .select("*")
    .eq("slug", slugify(slug))
    .maybeSingle();

  if (error) throw new Error(`Failed loading case study: ${error.message}`);
  return data;
}

export interface UpsertCaseStudyInput {
  slug: string;
  name?: string;
  eyebrow?: string;
  year?: string;
  summary?: string;
  role?: string;
  stack?: string[];
  challenge?: string;
  approach?: string;
  outcome?: string;
  images?: { src: string; alt: string; caption?: string }[];
  showcases?: {
    title: string;
    description: string;
    images: { src: string; alt: string }[];
    featured?: boolean;
  }[];
  links?: { label: string; href: string }[];
  published?: boolean;
}

export async function upsertCaseStudy(input: UpsertCaseStudyInput) {
  const client = getServiceClient();
  const normalizedSlug = slugify(input.slug);
  if (!normalizedSlug) {
    throw new Error("Case study slug cannot be empty.");
  }

  const existing = await getCaseStudy(normalizedSlug);

  if (existing) {
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.eyebrow !== undefined) patch.eyebrow = input.eyebrow.trim();
    if (input.year !== undefined) patch.year = input.year.trim();
    if (input.summary !== undefined) patch.summary = input.summary.trim();
    if (input.role !== undefined) patch.role = input.role.trim();
    if (input.stack !== undefined) patch.stack = input.stack;
    if (input.challenge !== undefined) patch.challenge = input.challenge.trim();
    if (input.approach !== undefined) patch.approach = input.approach.trim();
    if (input.outcome !== undefined) patch.outcome = input.outcome.trim();
    if (input.images !== undefined) {
      patch.images = input.images.map((img) => ({
        src: img.src.trim(),
        alt: img.alt.trim(),
        caption: img.caption?.trim() ?? "",
      }));
    }
    if (input.showcases !== undefined) patch.showcases = input.showcases;
    if (input.links !== undefined) patch.links = input.links;
    if (input.published !== undefined) patch.published = input.published;

    if (Object.keys(patch).length === 0) {
      return existing;
    }

    const { data, error } = await client
      .from("case_studies")
      .update(patch)
      .eq("slug", normalizedSlug)
      .select("*")
      .single();

    if (error) throw new Error(`Failed updating case study: ${error.message}`);
    return data;
  }

  if (
    !input.name?.trim() ||
    !input.eyebrow?.trim() ||
    !input.year?.trim() ||
    !input.summary?.trim() ||
    !input.role?.trim() ||
    !input.challenge?.trim() ||
    !input.approach?.trim() ||
    !input.outcome?.trim()
  ) {
    throw new Error(
      "Creating a new case study requires name, eyebrow, year, summary, role, challenge, approach, and outcome."
    );
  }

  const payload = {
    slug: normalizedSlug,
    name: input.name.trim(),
    eyebrow: input.eyebrow.trim(),
    year: input.year.trim(),
    summary: input.summary.trim(),
    role: input.role.trim(),
    stack: input.stack ?? [],
    challenge: input.challenge.trim(),
    approach: input.approach.trim(),
    outcome: input.outcome.trim(),
    images: (input.images ?? []).map((img) => ({
      src: img.src.trim(),
      alt: img.alt.trim(),
      caption: img.caption?.trim() ?? "",
    })),
    showcases: input.showcases ?? [],
    links: input.links ?? [],
    published: input.published ?? true,
  };

  const { data, error } = await client
    .from("case_studies")
    .insert(payload)
    .select("*")
    .single();

  if (error) throw new Error(`Failed creating case study: ${error.message}`);
  return data;
}

export async function deleteCaseStudy(
  slug: string,
  options?: { mode?: DeleteMode; confirmSlug?: string }
) {
  const client = getServiceClient();
  const normalizedSlug = slugify(slug);
  const existing = await getCaseStudy(normalizedSlug);
  if (!existing) {
    throw new Error(`Case study '${normalizedSlug}' was not found.`);
  }

  const mode = options?.mode ?? "unpublish";
  if (mode === "unpublish") {
    const { data, error } = await client
      .from("case_studies")
      .update({ published: false })
      .eq("slug", normalizedSlug)
      .select("slug, name, published")
      .single();
    if (error) throw new Error(`Failed unpublishing case study: ${error.message}`);
    return { mode: "unpublish", unpublished: true, caseStudy: data };
  }

  if (!options?.confirmSlug || slugify(options.confirmSlug) !== normalizedSlug) {
    throw new Error(
      `Permanent delete aborted: pass confirm_slug='${normalizedSlug}' to confirm deleting case study '${normalizedSlug}'.`
    );
  }

  const { data, error } = await client
    .from("case_studies")
    .delete()
    .eq("slug", normalizedSlug)
    .select("slug, name")
    .single();

  if (error) throw new Error(`Failed deleting case study: ${error.message}`);
  return { mode: "permanent", deleted: true, caseStudy: data };
}

export async function listPosts(filters?: { published?: boolean; tag?: string; search?: string }) {
  const client = getServiceClient();
  let query = client
    .from("posts")
    .select("*")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (typeof filters?.published === "boolean") {
    query = query.eq("published", filters.published);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Failed listing posts: ${error.message}`);

  let rows = data ?? [];
  if (filters?.tag) {
    const tagLower = filters.tag.trim().toLowerCase();
    rows = rows.filter((row) =>
      Array.isArray(row.tags) && row.tags.some((t: string) => t.toLowerCase() === tagLower)
    );
  }

  const term = filters?.search?.trim().toLowerCase();
  if (term) {
    rows = rows.filter(
      (row) =>
        String(row.title ?? "").toLowerCase().includes(term) ||
        String(row.slug ?? "").toLowerCase().includes(term) ||
        String(row.excerpt ?? "").toLowerCase().includes(term)
    );
  }

  return rows;
}

export async function getPost(lookup: { id?: string; slug?: string }) {
  const client = getServiceClient();
  if (!lookup.id && !lookup.slug) {
    throw new Error("Provide either 'id' or 'slug' to fetch a post.");
  }

  let query = client.from("posts").select("*");
  query = lookup.id ? query.eq("id", lookup.id) : query.eq("slug", slugify(lookup.slug!));

  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(`Failed loading post: ${error.message}`);
  return data;
}

export interface UpsertPostInput {
  id?: string;
  slug?: string;
  title?: string;
  excerpt?: string;
  content_md?: string;
  cover_image?: string | null;
  cover_alt?: string | null;
  cover_images?: { src: string; alt: string; caption?: string }[];
  tags?: string[];
  published?: boolean;
  published_at?: string | null;
}

async function findExistingPost(id?: string, slug?: string, title?: string) {
  if (id) {
    const byId = await getPost({ id });
    if (byId) return byId;
  }
  const candidateSlug = slug ? slugify(slug) : title ? slugify(title) : "";
  if (candidateSlug) {
    return getPost({ slug: candidateSlug });
  }
  return null;
}

export async function upsertPost(input: UpsertPostInput) {
  const client = getServiceClient();
  const existing = await findExistingPost(input.id, input.slug, input.title);

  if (existing) {
    const patch: Record<string, unknown> = {};
    if (input.slug !== undefined) {
      const normalized = slugify(input.slug);
      if (!normalized) throw new Error("Post slug cannot be empty.");
      patch.slug = normalized;
    }
    if (input.title !== undefined) {
      const trimmed = input.title.trim();
      if (!trimmed) throw new Error("Post title cannot be empty.");
      patch.title = trimmed;
    }
    if (input.excerpt !== undefined) patch.excerpt = input.excerpt.trim();
    if (input.content_md !== undefined) patch.content_md = input.content_md;
    if (input.tags !== undefined) patch.tags = input.tags;

    if (input.cover_images !== undefined) {
      const cleanGallery = input.cover_images
        .filter((item) => Boolean(item.src?.trim()))
        .map((item) => ({
          src: item.src.trim(),
          alt: item.alt?.trim() || "",
          ...(item.caption?.trim() ? { caption: item.caption.trim() } : {}),
        }));
      patch.cover_images = cleanGallery;
      if (input.cover_image === undefined) {
        patch.cover_image = cleanGallery[0]?.src ?? null;
      }
      if (input.cover_alt === undefined) {
        patch.cover_alt = cleanGallery[0]?.alt || cleanGallery[0]?.caption || null;
      }
    }
    if (input.cover_image !== undefined) {
      patch.cover_image = cleanNullableString(input.cover_image);
    }
    if (input.cover_alt !== undefined) {
      patch.cover_alt = cleanNullableString(input.cover_alt);
    }

    if (input.published !== undefined) {
      patch.published = input.published;
      if (input.published_at === undefined) {
        if (input.published && !existing.published_at) {
          patch.published_at = new Date().toISOString();
        } else if (!input.published) {
          patch.published_at = null;
        }
      }
    }
    if (input.published_at !== undefined) {
      patch.published_at = input.published_at;
    }

    if (Object.keys(patch).length === 0) {
      return existing;
    }

    const { data, error } = await client
      .from("posts")
      .update(patch)
      .eq("id", existing.id)
      .select("*")
      .single();

    if (error) throw new Error(`Failed updating post: ${error.message}`);
    return data;
  }

  if (!input.title?.trim() || input.content_md === undefined) {
    throw new Error("Creating a new post requires title and content_md.");
  }

  const normalizedSlug = slugify(input.slug?.trim() || input.title);
  if (!normalizedSlug) {
    throw new Error("Post slug cannot be empty.");
  }

  const cleanGallery = (input.cover_images ?? [])
    .filter((item) => Boolean(item.src?.trim()))
    .map((item) => ({
      src: item.src.trim(),
      alt: item.alt?.trim() || "",
      ...(item.caption?.trim() ? { caption: item.caption.trim() } : {}),
    }));

  const primaryCover = cleanGallery[0]?.src || cleanNullableString(input.cover_image) || null;
  const primaryAlt =
    cleanGallery[0]?.alt ||
    cleanGallery[0]?.caption ||
    cleanNullableString(input.cover_alt) ||
    null;

  const isPublished = input.published ?? false;
  let publishedAt: string | null = input.published_at ?? null;
  if (isPublished && !publishedAt) {
    publishedAt = new Date().toISOString();
  } else if (!isPublished && input.published_at === undefined) {
    publishedAt = null;
  }

  const payload = {
    ...(input.id ? { id: input.id } : {}),
    slug: normalizedSlug,
    title: input.title.trim(),
    excerpt: input.excerpt?.trim() ?? "",
    content_md: input.content_md,
    cover_image: primaryCover,
    cover_alt: primaryAlt,
    cover_images: cleanGallery,
    tags: input.tags ?? [],
    published: isPublished,
    published_at: publishedAt,
  };

  const { data, error } = await client.from("posts").insert(payload).select("*").single();
  if (error) throw new Error(`Failed creating post: ${error.message}`);
  return data;
}

export async function deletePost(lookup: {
  id?: string;
  slug?: string;
  mode?: DeleteMode;
  confirmSlug?: string;
}) {
  const client = getServiceClient();
  const existing = await getPost(lookup);
  if (!existing) {
    throw new Error(
      `No post matched ${lookup.id ? `id=${lookup.id}` : `slug=${lookup.slug}`}.`
    );
  }

  const mode = lookup.mode ?? "unpublish";
  if (mode === "unpublish") {
    const { data, error } = await client
      .from("posts")
      .update({ published: false })
      .eq("id", existing.id)
      .select("id, slug, title, published")
      .single();
    if (error) throw new Error(`Failed unpublishing post: ${error.message}`);
    return { mode: "unpublish", unpublished: true, post: data };
  }

  if (!lookup.confirmSlug || slugify(lookup.confirmSlug) !== existing.slug) {
    throw new Error(
      `Permanent delete aborted: pass confirm_slug='${existing.slug}' to confirm deleting post '${existing.slug}'.`
    );
  }

  const { data, error } = await client
    .from("posts")
    .delete()
    .eq("id", existing.id)
    .select("id, slug, title")
    .single();

  if (error) throw new Error(`Failed deleting post: ${error.message}`);
  return { mode: "permanent", deleted: true, post: data };
}

function sanitizeStorageFolder(folder?: string): string {
  const raw = (folder ?? "uploads").trim().replace(/\\/g, "/");
  const segments = raw
    .split("/")
    .map((s) => s.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^\.+/, ""))
    .filter((s) => s.length > 0 && s !== "." && s !== "..");
  return segments.join("/") || "uploads";
}

function sanitizeFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() || "upload.bin";
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^-+/, "");
  return safe || `file-${Date.now()}.bin`;
}

export function inferMimeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  const dotIdx = lower.lastIndexOf(".");
  if (dotIdx !== -1) {
    const mime = EXT_TO_MIME[lower.slice(dotIdx)];
    if (mime) return mime;
  }
  return "application/octet-stream";
}

export async function listMedia(folder?: string) {
  const client = getServiceClient();
  const prefix = folder?.trim() ? sanitizeStorageFolder(folder) : "";

  const { data, error } = await client.storage.from(STORAGE_BUCKET).list(prefix, {
    limit: 200,
    sortBy: { column: "created_at", order: "desc" },
  });
  if (error) throw new Error(`Failed listing media bucket: ${error.message}`);

  return (data ?? []).map((item) => {
    const objectPath = prefix ? `${prefix}/${item.name}` : item.name;
    const isFolder = item.id === null;
    const publicUrl = isFolder
      ? null
      : client.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath).data.publicUrl;
    return {
      name: item.name,
      path: objectPath,
      isFolder,
      publicUrl,
      createdAt: item.created_at ?? null,
      updatedAt: item.updated_at ?? null,
      metadata: item.metadata ?? null,
    };
  });
}

export async function getMedia(objectPath?: string) {
  if (!objectPath?.trim()) {
    return {
      constraints: MEDIA_CONSTRAINTS,
    };
  }

  const normalized = normalizeObjectPath(objectPath);
  const slashIdx = normalized.lastIndexOf("/");
  const dir = slashIdx === -1 ? "" : normalized.slice(0, slashIdx);
  const fileName = slashIdx === -1 ? normalized : normalized.slice(slashIdx + 1);

  const client = getServiceClient();
  const { data, error } = await client.storage.from(STORAGE_BUCKET).list(dir, {
    limit: 100,
    search: fileName,
  });
  if (error) throw new Error(`Failed checking media '${normalized}': ${error.message}`);

  const match = (data ?? []).find((item) => item.name === fileName && item.id !== null);
  const { data: urlData } = client.storage.from(STORAGE_BUCKET).getPublicUrl(normalized);

  return {
    exists: Boolean(match),
    path: normalized,
    publicUrl: match ? urlData.publicUrl : null,
    createdAt: match?.created_at ?? null,
    updatedAt: match?.updated_at ?? null,
    metadata: match?.metadata ?? null,
    constraints: MEDIA_CONSTRAINTS,
  };
}

export async function uploadMedia(input: {
  buffer: Buffer;
  filename: string;
  contentType?: string;
  folder?: string;
}) {
  if (input.buffer.byteLength === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (input.buffer.byteLength > MAX_MEDIA_BYTES) {
    throw new Error(`Uploaded file exceeds 15 MB limit (${input.buffer.byteLength} bytes).`);
  }

  const cleanFilename = sanitizeFilename(input.filename);
  const resolvedMime = (input.contentType?.trim() || inferMimeFromFilename(cleanFilename)).toLowerCase();
  if (!ALLOWED_MEDIA_TYPES.has(resolvedMime)) {
    throw new Error(
      `Unsupported content type '${resolvedMime}'. Allowed: ${MEDIA_CONSTRAINTS.allowedMimeTypes.join(", ")}`
    );
  }

  const safeFolder = sanitizeStorageFolder(input.folder);
  const objectPath = `${safeFolder}/${Date.now()}-${cleanFilename}`;
  const client = getServiceClient();

  const { error } = await client.storage.from(STORAGE_BUCKET).upload(objectPath, input.buffer, {
    contentType: resolvedMime,
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw new Error(`Failed uploading media: ${error.message}`);

  const { data: urlData } = client.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);
  return {
    bucket: STORAGE_BUCKET,
    path: objectPath,
    publicUrl: urlData.publicUrl,
    contentType: resolvedMime,
    sizeBytes: input.buffer.byteLength,
  };
}

export async function deleteMedia(objectPath: string, confirmPath?: string) {
  const cleaned = normalizeObjectPath(objectPath);
  const cleanedConfirm = confirmPath ? normalizeObjectPath(confirmPath) : "";
  if (!cleanedConfirm || cleanedConfirm !== cleaned) {
    throw new Error(
      `Permanent media delete aborted: pass confirm_path='${cleaned}' to confirm removing '${cleaned}' from '${STORAGE_BUCKET}'.`
    );
  }

  const client = getServiceClient();
  const { data, error } = await client.storage.from(STORAGE_BUCKET).remove([cleaned]);
  if (error) throw new Error(`Failed deleting media '${cleaned}': ${error.message}`);

  return { deleted: data ?? [], path: cleaned };
}

export async function getCmsSnapshot() {
  const [settings, projects, caseStudies, posts] = await Promise.all([
    getSiteSettings(),
    listProjects(),
    listCaseStudies(),
    listPosts(),
  ]);

  return {
    counts: {
      projects: projects.length,
      featuredProjects: projects.filter((p) => p.featured).length,
      caseStudies: caseStudies.length,
      posts: posts.length,
      publishedPosts: posts.filter((p) => p.published).length,
    },
    categoryLabels: PROJECT_CATEGORY_LABELS,
    mediaConstraints: MEDIA_CONSTRAINTS,
    settings,
    projects: projects.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      categoryLabel:
        PROJECT_CATEGORY_LABELS[p.category as ProjectCategory] ?? String(p.category ?? ""),
      featured: p.featured,
      published: p.published,
      sort_order: p.sort_order,
    })),
    caseStudies: caseStudies.map((cs) => ({
      slug: cs.slug,
      name: cs.name,
      published: cs.published,
    })),
    posts: posts.map((post) => ({
      id: post.id,
      slug: post.slug,
      title: post.title,
      published: post.published,
      published_at: post.published_at,
    })),
  };
}
