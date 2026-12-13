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
  category?: "rust" | "web" | "ai";
  featured?: boolean;
  published?: boolean;
  search?: string;
}) {
  const client = getServiceClient();
  let query = client.from("projects").select("*").order("sort_order", { ascending: true });

  if (filters?.category) query = query.eq("category", filters.category);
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
  query = lookup.id ? query.eq("id", lookup.id) : query.eq("slug", lookup.slug!);

  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(`Failed loading project: ${error.message}`);
  return data;
}

export interface UpsertProjectInput {
  id?: string;
  slug?: string;
  name: string;
  description: string;
  tags?: string[];
  status?: string;
  year: string;
  category: "rust" | "web" | "ai";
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

export async function upsertProject(input: UpsertProjectInput) {
  const client = getServiceClient();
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
    category: input.category,
    image: input.image?.trim() || null,
    image_alt: input.image_alt?.trim() || null,
    website_url: input.website_url?.trim() || null,
    github_url: input.github_url?.trim() || null,
    case_study_slug: input.case_study_slug?.trim() || null,
    featured: input.featured ?? false,
    featured_summary: input.featured_summary?.trim() || null,
    sort_order: input.sort_order ?? 0,
    published: input.published ?? true,
  };

  const conflictTarget = input.id ? "id" : "slug";
  const { data, error } = await client
    .from("projects")
    .upsert(payload, { onConflict: conflictTarget })
    .select("*")
    .single();

  if (error) throw new Error(`Failed saving project: ${error.message}`);
  return data;
}

export async function deleteProject(lookup: { id?: string; slug?: string }) {
  const client = getServiceClient();
  if (!lookup.id && !lookup.slug) {
    throw new Error("Provide either 'id' or 'slug' to delete a project.");
  }

  let query = client.from("projects").delete();
  query = lookup.id ? query.eq("id", lookup.id) : query.eq("slug", lookup.slug!);

  const { data, error } = await query.select("id, slug, name");
  if (error) throw new Error(`Failed deleting project: ${error.message}`);
  if (!data || data.length === 0) {
    throw new Error(`No project matched ${lookup.id ? `id=${lookup.id}` : `slug=${lookup.slug}`}.`);
  }
  return data[0];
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
  name: string;
  eyebrow: string;
  year: string;
  summary: string;
  role: string;
  stack?: string[];
  challenge: string;
  approach: string;
  outcome: string;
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
    .upsert(payload, { onConflict: "slug" })
    .select("*")
    .single();

  if (error) throw new Error(`Failed saving case study: ${error.message}`);
  return data;
}

export async function deleteCaseStudy(slug: string) {
  const client = getServiceClient();
  const normalizedSlug = slugify(slug);
  const { data, error } = await client
    .from("case_studies")
    .delete()
    .eq("slug", normalizedSlug)
    .select("slug, name");

  if (error) throw new Error(`Failed deleting case study: ${error.message}`);
  if (!data || data.length === 0) {
    throw new Error(`Case study '${normalizedSlug}' was not found.`);
  }
  return data[0];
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
  query = lookup.id ? query.eq("id", lookup.id) : query.eq("slug", lookup.slug!);

  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(`Failed loading post: ${error.message}`);
  return data;
}

export interface UpsertPostInput {
  id?: string;
  slug?: string;
  title: string;
  excerpt?: string;
  content_md: string;
  cover_image?: string | null;
  cover_alt?: string | null;
  cover_images?: { src: string; alt: string; caption?: string }[];
  tags?: string[];
  published?: boolean;
  published_at?: string | null;
}

export async function upsertPost(input: UpsertPostInput) {
  const client = getServiceClient();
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

  const primaryCover = cleanGallery[0]?.src || input.cover_image?.trim() || null;
  const primaryAlt =
    cleanGallery[0]?.alt || cleanGallery[0]?.caption || input.cover_alt?.trim() || null;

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

  const conflictTarget = input.id ? "id" : "slug";
  const { data, error } = await client
    .from("posts")
    .upsert(payload, { onConflict: conflictTarget })
    .select("*")
    .single();

  if (error) throw new Error(`Failed saving post: ${error.message}`);
  return data;
}

export async function deletePost(lookup: { id?: string; slug?: string }) {
  const client = getServiceClient();
  if (!lookup.id && !lookup.slug) {
    throw new Error("Provide either 'id' or 'slug' to delete a post.");
  }

  let query = client.from("posts").delete();
  query = lookup.id ? query.eq("id", lookup.id) : query.eq("slug", lookup.slug!);

  const { data, error } = await query.select("id, slug, title");
  if (error) throw new Error(`Failed deleting post: ${error.message}`);
  if (!data || data.length === 0) {
    throw new Error(`No post matched ${lookup.id ? `id=${lookup.id}` : `slug=${lookup.slug}`}.`);
  }
  return data[0];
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
      `Unsupported content type '${resolvedMime}'. Allowed: ${Array.from(ALLOWED_MEDIA_TYPES).join(", ")}`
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

export async function deleteMedia(objectPath: string) {
  const cleaned = objectPath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("..")) {
    throw new Error("Invalid media object path.");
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
    settings,
    projects: projects.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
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
