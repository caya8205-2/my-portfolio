import { useEffect, useState } from "react";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { useReveal } from "../hooks/useReveal";
import { ProjectCategory, ProjectRecord } from "../types/cms";
import "./Projects.css";

type FilterKey = "all" | "cases" | ProjectCategory;

const filters: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "cases", label: "Case studies" },
  { key: "rust", label: "Systems & CLI" },
  { key: "web", label: "Web & ERP" },
  { key: "ai", label: "AI & Agents" },
];

function countForFilter(list: ProjectRecord[], key: FilterKey): number {
  if (key === "all") return list.length;
  if (key === "cases") return list.filter((p) => Boolean(p.case_study_slug)).length;
  return list.filter((p) => p.category === key).length;
}

function detectThemeMode(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  const attr = document.documentElement.dataset.mode;
  if (attr === "light" || attr === "dark") return attr;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

const DEVICON_BASE = "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons";

function getTagIconSrc(tag: string, mode: "light" | "dark"): string | null {
  switch (tag) {
    case "Rust":
      return `https://cdn.simpleicons.org/rust/${mode === "dark" ? "DEA584" : "161616"}`;
    case "Fastify":
      return `https://cdn.simpleicons.org/fastify/${mode === "dark" ? "F4F4F5" : "161616"}`;
    case "FFmpeg":
      return `https://cdn.simpleicons.org/ffmpeg/${mode === "dark" ? "4ADE80" : "007808"}`;
    case "Spotify API":
      return `https://cdn.simpleicons.org/spotify/${mode === "dark" ? "1ED760" : "1DB954"}`;
    case "Unsloth":
      return "/logos/unsloth.png";
    case "TypeScript":
      return `${DEVICON_BASE}/typescript/typescript-original.svg`;
    case "React":
      return `${DEVICON_BASE}/react/react-original.svg`;
    case "Tauri":
      return `${DEVICON_BASE}/tauri/tauri-original.svg`;
    case "SQLite":
      return `${DEVICON_BASE}/sqlite/sqlite-original.svg`;
    case "Laravel":
      return `${DEVICON_BASE}/laravel/laravel-original.svg`;
    case "PHP":
      return `${DEVICON_BASE}/php/php-original.svg`;
    case "MySQL":
      return `${DEVICON_BASE}/mysql/mysql-original.svg`;
    case "Tailwind CSS":
      return `${DEVICON_BASE}/tailwindcss/tailwindcss-original.svg`;
    case "SvelteKit":
    case "Svelte":
      return `${DEVICON_BASE}/svelte/svelte-original.svg`;
    case "Node.js":
      return `${DEVICON_BASE}/nodejs/nodejs-original.svg`;
    case "Bun":
      return `${DEVICON_BASE}/bun/bun-original.svg`;
    case "C#":
      return `${DEVICON_BASE}/csharp/csharp-original.svg`;
    case "ASP.NET Core":
    case ".NET 10":
      return `${DEVICON_BASE}/dotnetcore/dotnetcore-original.svg`;
    case "MongoDB":
      return `${DEVICON_BASE}/mongodb/mongodb-original.svg`;
    case "Supabase":
      return `${DEVICON_BASE}/supabase/supabase-original.svg`;
    case "Discord.js":
      return `${DEVICON_BASE}/discordjs/discordjs-original.svg`;
    case "Python":
      return `${DEVICON_BASE}/python/python-original.svg`;
    case "PostgreSQL":
      return `${DEVICON_BASE}/postgresql/postgresql-original.svg`;
    case "Docker":
      return `${DEVICON_BASE}/docker/docker-original.svg`;
    default:
      return null;
  }
}

function ProjectTags({
  tags,
  mode,
  failedIcons,
  onFail,
}: {
  tags: string[];
  mode: "light" | "dark";
  failedIcons: Record<string, boolean>;
  onFail: (tag: string) => void;
}) {
  return (
    <div className="project-tags">
      {tags.slice(0, 4).map((t) => {
        const iconSrc = getTagIconSrc(t, mode);
        return (
          <span key={t} className="tag tag--out project-tag">
            {iconSrc && !failedIcons[t] && (
              <img
                src={iconSrc}
                alt=""
                width={14}
                height={14}
                className="project-tag-icon"
                onError={() => onFail(t)}
              />
            )}
            <span>{t}</span>
          </span>
        );
      })}
    </div>
  );
}

export default function Projects({ onCaseStudy: _onCaseStudy }: { onCaseStudy: (path: string) => void }) {
  const { data } = usePortfolioData();
  const onCaseStudy = (path?: string) => {
    if (path) _onCaseStudy(path);
  };
  const [filter, setFilter] = useState<FilterKey>("all");
  const [mode, setMode] = useState<"light" | "dark">(detectThemeMode);
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});
  const revealRef = useReveal<HTMLDivElement>();

  const publishedProjects = [...data.projects]
    .filter((p) => p.published)
    .sort((a, b) => a.sort_order - b.sort_order);

  useEffect(() => {
    const update = () => setMode(detectThemeMode());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-mode"],
    });
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    media?.addEventListener("change", update);
    return () => {
      observer.disconnect();
      media?.removeEventListener("change", update);
    };
  }, []);

  const markFailed = (tag: string) => {
    setFailedIcons((prev) => (prev[tag] ? prev : { ...prev, [tag]: true }));
  };

  const visibleProjects = publishedProjects.filter((p) => {
    if (filter === "all") return true;
    if (filter === "cases") return Boolean(p.case_study_slug);
    return p.category === filter;
  });

  const visualProjects = visibleProjects.filter((p) => Boolean(p.image));
  const archiveProjects = visibleProjects.filter((p) => !p.image);

  return (
    <section className="projects section-pad-m" id="projects">
      <div className="container">
        <div ref={revealRef} data-reveal="" className="projects-header">
          <div className="section-head">
            <h2 className="projects-heading">Selected work, 2024 to 2026</h2>
            <p className="lead">
              {publishedProjects.length} projects across Rust CLI tools, Tauri desktop software, multi-company ERP, local game server emulators, and AI tooling.
            </p>
          </div>

          <div className="projects-filters" role="group" aria-label="Filter projects by category">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                className={`filter-chip ${filter === f.key ? "tag tag--on" : "tag tag--out"}`}
                onClick={() => setFilter(f.key)}
              >
                <span>{f.label}</span>
                <span className="filter-count num">{countForFilter(publishedProjects, f.key)}</span>
              </button>
            ))}
          </div>
        </div>

        <div key={filter} className="panel-animate">
          {visualProjects.length > 0 && (
            <div className={`projects-grid projects-grid-${visualProjects.length}`}>
              {visualProjects.map((p, idx) => {
                const caseStudyPath = p.case_study_slug ? `/projects/${p.case_study_slug}` : undefined;
                const slotNum = String(p.sort_order || idx + 1).padStart(2, "0");
                return (
                  <article
                    key={p.id || p.slug}
                    className={`project-card ${idx === 0 && visualProjects.length % 2 === 1 ? "project-card--lead" : ""}`}
                  >
                    <div
                      className="project-thumb"
                      data-slot={`project-${slotNum}`}
                      data-kind="product"
                      data-alt={p.image_alt || p.name}
                    >
                      <img
                        src={p.image}
                        alt={p.image_alt || p.name}
                        width={1600}
                        height={1000}
                        {...(idx === 0 ? ({ fetchpriority: "high" } as Record<string, string>) : {})}
                      />
                    </div>

                    <div className="project-card-body">
                      <div className="project-card-top">
                        <h3 className="project-name">{p.name}</h3>
                        <div className="project-meta">
                          <span className={`tag ${p.status.includes("Open Source") ? "tag--in" : "tag--out"}`}>
                            {p.status}
                          </span>
                          <span className="project-year num">{p.year}</span>
                        </div>
                      </div>

                      <p className="project-desc">{p.description}</p>

                      <ProjectTags
                        tags={p.tags}
                        mode={mode}
                        failedIcons={failedIcons}
                        onFail={markFailed}
                      />

                      <div className="project-links">
                        {caseStudyPath && (
                          <a
                            href={caseStudyPath}
                            className="project-link project-link--primary"
                            onClick={(event) => { event.preventDefault(); onCaseStudy(caseStudyPath); }}
                          >
                            Read case study
                          </a>
                        )}
                        {p.website_url && (
                          <a href={p.website_url} target="_blank" rel="noreferrer" className="project-link">
                            Website
                          </a>
                        )}
                        {p.github_url && (
                          <a href={p.github_url} target="_blank" rel="noreferrer" className="project-link">
                            GitHub
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {archiveProjects.length > 0 && (
            <div className="projects-archive">
              <h3 className="projects-archive-title">Engineering index</h3>
              <div className="ruled projects-rows">
                {archiveProjects.map((p, idx) => {
                  const caseStudyPath = p.case_study_slug ? `/projects/${p.case_study_slug}` : undefined;
                  return (
                    <article key={p.id || p.slug} className="project-row">
                      <span className="project-num num">{String(idx + 1).padStart(2, "0")}</span>

                      <div className="project-row-main">
                        <div className="project-row-head">
                          <h4 className="project-row-name">{p.name}</h4>
                          <span className={`tag ${p.status.includes("Open Source") ? "tag--in" : "tag--out"}`}>{p.status}</span>
                          <span className="project-year num">{p.year}</span>
                        </div>
                        <p className="project-desc">{p.description}</p>
                        <ProjectTags
                          tags={p.tags}
                          mode={mode}
                          failedIcons={failedIcons}
                          onFail={markFailed}
                        />
                      </div>

                      <div className="project-row-actions">
                        {caseStudyPath && (
                          <a
                            href={caseStudyPath}
                            className="project-link project-link--primary"
                            onClick={(event) => { event.preventDefault(); onCaseStudy(caseStudyPath); }}
                          >
                            Read case study
                          </a>
                        )}
                        {p.website_url && (
                          <a href={p.website_url} target="_blank" rel="noreferrer" className="project-link">
                            Website
                          </a>
                        )}
                        {p.github_url && (
                          <a href={p.github_url} target="_blank" rel="noreferrer" className="project-link">
                            GitHub
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
