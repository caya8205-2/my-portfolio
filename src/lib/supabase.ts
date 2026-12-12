import { createClient, Session, SupabaseClient } from "@supabase/supabase-js";
import { defaultPortfolioData } from "../data/defaults";
import {
  BlogPostRecord,
  CaseStudyRecord,
  PortfolioSnapshot,
  ProjectRecord,
  SiteSettings,
} from "../types/cms";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || "";
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

function mapProjectRow(row: Record<string, unknown>): ProjectRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    status: String(row.status ?? "Personal"),
    year: String(row.year ?? "2026"),
    category: (row.category as ProjectRecord["category"]) || "rust",
    image: row.image ? String(row.image) : undefined,
    image_alt: row.image_alt ? String(row.image_alt) : undefined,
    website_url: row.website_url ? String(row.website_url) : undefined,
    github_url: row.github_url ? String(row.github_url) : undefined,
    case_study_slug: row.case_study_slug ? String(row.case_study_slug) : undefined,
    featured: Boolean(row.featured),
    featured_summary: row.featured_summary ? String(row.featured_summary) : undefined,
    sort_order: Number(row.sort_order ?? 0),
    published: Boolean(row.published ?? true),
  };
}

function mapCaseStudyRow(row: Record<string, unknown>): CaseStudyRecord {
  return {
    slug: String(row.slug),
    name: String(row.name),
    eyebrow: String(row.eyebrow ?? ""),
    year: String(row.year ?? "2026"),
    summary: String(row.summary ?? ""),
    role: String(row.role ?? ""),
    stack: Array.isArray(row.stack) ? row.stack.map(String) : [],
    challenge: String(row.challenge ?? ""),
    approach: String(row.approach ?? ""),
    outcome: String(row.outcome ?? ""),
    images: Array.isArray(row.images) ? (row.images as CaseStudyRecord["images"]) : [],
    showcases: Array.isArray(row.showcases) && row.showcases.length > 0
      ? (row.showcases as CaseStudyRecord["showcases"])
      : undefined,
    links: Array.isArray(row.links) && row.links.length > 0
      ? (row.links as CaseStudyRecord["links"])
      : undefined,
    published: Boolean(row.published ?? true),
  };
}

function mapPostRow(row: Record<string, unknown>): BlogPostRecord {
  const coverImage = row.cover_image ? String(row.cover_image) : undefined;
  const coverAlt = row.cover_alt ? String(row.cover_alt) : undefined;
  const rawGallery = Array.isArray(row.cover_images) ? row.cover_images : [];
  const parsedGallery = rawGallery
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      src: String(item.src ?? ""),
      alt: String(item.alt ?? ""),
      caption: item.caption ? String(item.caption) : undefined,
    }))
    .filter((item) => Boolean(item.src.trim()));

  const coverImages =
    parsedGallery.length > 0
      ? parsedGallery
      : coverImage
        ? [{ src: coverImage, alt: coverAlt ?? "" }]
        : [];

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    excerpt: String(row.excerpt ?? ""),
    content_md: String(row.content_md ?? ""),
    cover_image: coverImage,
    cover_alt: coverAlt,
    cover_images: coverImages,
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    published: Boolean(row.published),
    published_at: row.published_at ? String(row.published_at) : undefined,
    created_at: row.created_at ? String(row.created_at) : undefined,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function fetchPublicPortfolio(): Promise<PortfolioSnapshot> {
  if (!supabase) return defaultPortfolioData;

  const [settingsRes, projectsRes, caseStudiesRes, postsRes] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", "main").maybeSingle(),
    supabase.from("projects").select("*").eq("published", true).order("sort_order", { ascending: true }),
    supabase.from("case_studies").select("*").eq("published", true),
    supabase.from("posts").select("*").eq("published", true).order("published_at", { ascending: false }),
  ]);

  const errors = [settingsRes.error, projectsRes.error, caseStudiesRes.error, postsRes.error].filter(Boolean);
  if (errors.length > 0) {
    throw new Error(errors.map((e) => e!.message).join("; "));
  }

  const settings: SiteSettings = settingsRes.data
    ? {
        hero: settingsRes.data.hero ?? defaultPortfolioData.settings.hero,
        about: settingsRes.data.about ?? defaultPortfolioData.settings.about,
        skills: settingsRes.data.skills ?? defaultPortfolioData.settings.skills,
        approach: settingsRes.data.approach ?? defaultPortfolioData.settings.approach,
        contact: settingsRes.data.contact ?? defaultPortfolioData.settings.contact,
      }
    : defaultPortfolioData.settings;

  const projects =
    projectsRes.data && projectsRes.data.length > 0
      ? projectsRes.data.map((r) => mapProjectRow(r as Record<string, unknown>))
      : defaultPortfolioData.projects;

  const caseStudies: Record<string, CaseStudyRecord> =
    caseStudiesRes.data && caseStudiesRes.data.length > 0
      ? Object.fromEntries(
          caseStudiesRes.data.map((r) => {
            const mapped = mapCaseStudyRow(r as Record<string, unknown>);
            return [mapped.slug, mapped];
          })
        )
      : defaultPortfolioData.caseStudies;

  const posts = postsRes.data
    ? postsRes.data.map((r) => mapPostRow(r as Record<string, unknown>))
    : [];

  return { settings, projects, caseStudies, posts };
}

export async function fetchAdminPortfolio(): Promise<PortfolioSnapshot> {
  if (!supabase) return defaultPortfolioData;

  const [settingsRes, projectsRes, caseStudiesRes, postsRes] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", "main").maybeSingle(),
    supabase.from("projects").select("*").order("sort_order", { ascending: true }),
    supabase.from("case_studies").select("*"),
    supabase.from("posts").select("*").order("updated_at", { ascending: false }),
  ]);

  const errors = [settingsRes.error, projectsRes.error, caseStudiesRes.error, postsRes.error].filter(Boolean);
  if (errors.length > 0) {
    throw new Error(errors.map((e) => e!.message).join("; "));
  }

  const settings: SiteSettings = settingsRes.data
    ? {
        hero: settingsRes.data.hero ?? defaultPortfolioData.settings.hero,
        about: settingsRes.data.about ?? defaultPortfolioData.settings.about,
        skills: settingsRes.data.skills ?? defaultPortfolioData.settings.skills,
        approach: settingsRes.data.approach ?? defaultPortfolioData.settings.approach,
        contact: settingsRes.data.contact ?? defaultPortfolioData.settings.contact,
      }
    : defaultPortfolioData.settings;

  const projects = projectsRes.data
    ? projectsRes.data.map((r) => mapProjectRow(r as Record<string, unknown>))
    : [];

  const caseStudies: Record<string, CaseStudyRecord> = caseStudiesRes.data
    ? Object.fromEntries(
        caseStudiesRes.data.map((r) => {
          const mapped = mapCaseStudyRow(r as Record<string, unknown>);
          return [mapped.slug, mapped];
        })
      )
    : {};

  const posts = postsRes.data
    ? postsRes.data.map((r) => mapPostRow(r as Record<string, unknown>))
    : [];

  return { settings, projects, caseStudies, posts };
}

export async function signInWithPassword(email: string, password: string): Promise<Session> {
  if (!supabase) throw new Error("Supabase environment variables are not configured.");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error("No active session returned.");
  return data.session;
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function getSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function checkIsAdmin(userId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return false;
  return Boolean(data);
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("site_settings").upsert({
    id: "main",
    hero: settings.hero,
    about: settings.about,
    skills: settings.skills,
    approach: settings.approach,
    contact: settings.contact,
  });
  if (error) throw new Error(error.message);
}

export async function upsertProject(project: ProjectRecord): Promise<ProjectRecord> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const isDefault = project.id.startsWith("default-") || project.id.startsWith("local-");
  const payload = {
    ...(isDefault ? {} : { id: project.id }),
    slug: project.slug,
    name: project.name,
    description: project.description,
    tags: project.tags,
    status: project.status,
    year: project.year,
    category: project.category,
    image: project.image || null,
    image_alt: project.image_alt || null,
    website_url: project.website_url || null,
    github_url: project.github_url || null,
    case_study_slug: project.case_study_slug || null,
    featured: project.featured,
    featured_summary: project.featured_summary || null,
    sort_order: project.sort_order,
    published: project.published,
  };

  const { data, error } = await supabase
    .from("projects")
    .upsert(payload, { onConflict: "slug" })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapProjectRow(data as Record<string, unknown>);
}

export async function deleteProject(id: string): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function reorderProjects(projects: ProjectRecord[]): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const updates = projects.map((p, index) => ({
    slug: p.slug,
    name: p.name,
    description: p.description,
    tags: p.tags,
    status: p.status,
    year: p.year,
    category: p.category,
    image: p.image || null,
    image_alt: p.image_alt || null,
    website_url: p.website_url || null,
    github_url: p.github_url || null,
    case_study_slug: p.case_study_slug || null,
    featured: p.featured,
    featured_summary: p.featured_summary || null,
    sort_order: index + 1,
    published: p.published,
  }));
  const { error } = await supabase.from("projects").upsert(updates, { onConflict: "slug" });
  if (error) throw new Error(error.message);
}

export async function upsertCaseStudy(cs: CaseStudyRecord): Promise<CaseStudyRecord> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase
    .from("case_studies")
    .upsert(
      {
        slug: cs.slug,
        name: cs.name,
        eyebrow: cs.eyebrow,
        year: cs.year,
        summary: cs.summary,
        role: cs.role,
        stack: cs.stack,
        challenge: cs.challenge,
        approach: cs.approach,
        outcome: cs.outcome,
        images: cs.images,
        showcases: cs.showcases ?? [],
        links: cs.links ?? [],
        published: cs.published,
      },
      { onConflict: "slug" }
    )
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapCaseStudyRow(data as Record<string, unknown>);
}

export async function deleteCaseStudy(slug: string): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("case_studies").delete().eq("slug", slug);
  if (error) throw new Error(error.message);
}

export async function upsertPost(post: BlogPostRecord): Promise<BlogPostRecord> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const isLocal = !post.id || post.id.startsWith("local-");
  const publishedAt = post.published
    ? post.published_at || new Date().toISOString()
    : post.published_at || null;

  const cleanedImages = (post.cover_images ?? [])
    .map((img) => ({
      src: img.src.trim(),
      alt: img.alt.trim(),
      caption: img.caption?.trim() || undefined,
    }))
    .filter((img) => Boolean(img.src));

  const primaryCover = cleanedImages[0]?.src || post.cover_image?.trim() || null;
  const primaryAlt =
    cleanedImages[0]?.alt || cleanedImages[0]?.caption || post.cover_alt?.trim() || null;

  const payload = {
    ...(isLocal ? {} : { id: post.id }),
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    content_md: post.content_md,
    cover_image: primaryCover,
    cover_alt: primaryAlt,
    cover_images: cleanedImages,
    tags: post.tags,
    published: post.published,
    published_at: publishedAt,
  };

  const { data, error } = await supabase
    .from("posts")
    .upsert(payload, { onConflict: "slug" })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapPostRow(data as Record<string, unknown>);
}

export async function deletePost(id: string): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function uploadMediaFile(file: File, folder: string): Promise<string> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const ext = file.name.split(".").pop()?.toLowerCase() || "webp";
  const baseName = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
  const path = `${folder}/${Date.now()}-${baseName || "image"}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("portfolio-media")
    .upload(path, file, { upsert: true });
  if (uploadError) throw new Error(uploadError.message);

  const { data } = supabase.storage.from("portfolio-media").getPublicUrl(path);
  return data.publicUrl;
}

export async function seedInitialPortfolioData(): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");

  await saveSiteSettings(defaultPortfolioData.settings);

  const projectPayloads = defaultPortfolioData.projects.map((p) => ({
    slug: p.slug,
    name: p.name,
    description: p.description,
    tags: p.tags,
    status: p.status,
    year: p.year,
    category: p.category,
    image: p.image || null,
    image_alt: p.image_alt || null,
    website_url: p.website_url || null,
    github_url: p.github_url || null,
    case_study_slug: p.case_study_slug || null,
    featured: p.featured,
    featured_summary: p.featured_summary || null,
    sort_order: p.sort_order,
    published: p.published,
  }));
  const { error: projErr } = await supabase
    .from("projects")
    .upsert(projectPayloads, { onConflict: "slug" });
  if (projErr) throw new Error(projErr.message);

  const casePayloads = Object.values(defaultPortfolioData.caseStudies).map((cs) => ({
    slug: cs.slug,
    name: cs.name,
    eyebrow: cs.eyebrow,
    year: cs.year,
    summary: cs.summary,
    role: cs.role,
    stack: cs.stack,
    challenge: cs.challenge,
    approach: cs.approach,
    outcome: cs.outcome,
    images: cs.images,
    showcases: cs.showcases ?? [],
    links: cs.links ?? [],
    published: cs.published,
  }));
  const { error: csErr } = await supabase
    .from("case_studies")
    .upsert(casePayloads, { onConflict: "slug" });
  if (csErr) throw new Error(csErr.message);
}
