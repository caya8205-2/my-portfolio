import { useEffect, useState } from "react";
import { useReveal } from "../hooks/useReveal";
import "./Projects.css";

type Project = {
  num: string;
  name: string;
  desc: string;
  tags: string[];
  status: string;
  year: string;
  category: "rust" | "web" | "ai";
  image?: string;
  alt?: string;
  links?: {
    website?: string;
    github?: string;
  };
  caseStudy?: string;
};

const projects: Project[] = [
  {
    num: "01",
    name: "innertube-rs",
    desc: "Asynchronous Rust port of YouTube.js (InnerTube API client). Replaces Node.js sidecars and heavy CLI subprocesses across Noctune and AVPull with native format resolution, cipher deciphering, feed parsing, and streaming.",
    tags: ["Rust", "YouTube InnerTube", "Async Tokio", "Reqwest", "Streaming", "Open Source"],
    status: "Personal / Open Source",
    year: "2026",
    category: "rust",
    links: {
      website: "",
      github: "https://github.com/caya8205-2/innertube-rs",
    },
    caseStudy: "/projects/innertube-rs",
  },
  {
    num: "02",
    name: "spotstream",
    desc: "Lightweight Rust CLI adapter built on librespot for direct Spotify audio decryption, playlist fetching, and metadata extraction. Pipes decoded 44.1kHz stereo PCM directly to stdout for Discord bots, media servers, and FFmpeg pipelines, published on crates.io.",
    tags: ["Rust", "librespot", "CLI", "PCM Streaming", "crates.io", "Open Source"],
    status: "Personal / Open Source",
    year: "2026",
    category: "rust",
    links: {
      website: "https://docs.rs/spotstream/0.1.0/spotstream/",
      github: "https://github.com/caya8205-2/spotstream",
    },
  },
  {
    num: "03",
    name: "Noctune",
    desc: "Local-first desktop music player combining Spotify discovery, YouTube playback, synced lyrics, Nightly Mix playlists, smart autoqueue, cache learning, and background prefetch in a Tauri app.",
    tags: ["TypeScript", "React", "Fastify", "Rust", "Tauri", "SQLite"],
    status: "Personal",
    year: "2026",
    category: "rust",
    image: "/noctune/noctune-full-player.webp",
    alt: "Noctune full player screen showing playback queue and active track",
    links: {
      website: "https://noctune.web.id",
      github: "https://github.com/caya8205-2/noctune",
    },
    caseStudy: "/projects/noctune",
  },
  {
    num: "04",
    name: "ERP Tumbuh",
    desc: "Internal multi-company ERP platform for companies, branches, roles, inventory, purchasing, accounts payable, payments, and accounting foundations with per-company financial-book isolation and audit logs.",
    tags: ["Laravel", "PHP", "MySQL", "Tailwind CSS", "Blade", "Alpine.js"],
    status: "Internal / Team Project",
    year: "2026",
    category: "web",
    image: "/erp-tumbuh/erp-setup-dashboard.webp",
    alt: "ERP Tumbuh setup dashboard showing operational steps and company readiness",
    caseStudy: "/projects/erp-tumbuh",
  },
  {
    num: "05",
    name: "Pockt",
    desc: "Self-hosted personal finance tracker calculating real-time spendable cash after bills and payday allocations, with single-owner auth, bilingual ID/EN support, dual themes, and an MCP server for AI agents.",
    tags: ["SvelteKit", "TypeScript", "Fastify", "MCP Server", "Drizzle ORM", "SQLite"],
    status: "Personal",
    year: "2026",
    category: "web",
    image: "/pockt/dashboard-light.webp",
    alt: "Pockt personal finance dashboard showing disposable cash and cash flow",
    links: {
      website: "",
      github: "https://github.com/caya8205-2/pockt",
    },
    caseStudy: "/projects/pockt",
  },
  {
    num: "06",
    name: "AVPull",
    desc: "Open-source Node.js and Bun CLI for downloading YouTube audio or video into MP3, WAV, MP4, and WebM. Bundles FFmpeg, supports batch queues, and ships on npm.",
    tags: ["Node.js", "Bun", "FFmpeg", "CLI", "npm Package", "youtubei.js"],
    status: "Personal",
    year: "2026",
    category: "rust",
    image: "/avpull/avpull-help.webp",
    alt: "AVPull command line interface help screen showing format and batch options",
    links: {
      website: "https://caya8205-2.github.io/avpull",
      github: "https://github.com/caya8205-2/avpull",
    },
    caseStudy: "/projects/avpull",
  },
  {
    num: "07",
    name: "ferrum-scan",
    desc: "Multithreaded repository scanner and health inspector CLI written in Rust. Traverses directories in parallel to report LOC breakdown, duplicate files via content hashing, storage use, and Git health.",
    tags: ["Rust", "CLI", "Rayon", "Clap", "Git Analytics", "Open Source"],
    status: "Personal",
    year: "2026",
    category: "rust",
    image: "/ferrum-scan/ferrum-scan-demo.webp",
    alt: "ferrum-scan terminal scan output showing language LOC breakdown and speed",
    links: {
      website: "",
      github: "https://github.com/caya8205-2/ferrum-scan",
    },
    caseStudy: "/projects/ferrum-scan",
  },
  {
    num: "08",
    name: "selena-port",
    desc: "Local offline game server emulator fork (AscNet / InfiniteLoop) for Punishing: Gray Raven. Adds a dedicated setup launcher, SHA-256 verified Kuro Launcher client support, and a browser self-service panel for inspecting saves and managing inventory without chat commands.",
    tags: ["C#", "Rust", "MongoDB", "mitmproxy", "Game Server Emulator", "Open Source"],
    status: "Open Source Fork",
    year: "2026",
    category: "rust",
    links: {
      website: "",
      github: "https://github.com/caya8205-2/selena-port",
    },
  },
  {
    num: "09",
    name: "Shittim-Server (Blue Archive Local Emulator)",
    desc: "Actively maintained continuation of Neoexm/Shittim-Server (unmaintained upstream since August): a local C# / ASP.NET Core (.NET 10) server emulator for Blue Archive (Steam 1.93) backed by SQLite and mitmproxy. Fixes packet-handler exceptions, squad preset saving, and proxy stability while adding new features such as mock leaderboards for raids and PvP.",
    tags: ["C#", "ASP.NET Core", "SQLite", "mitmproxy", ".NET 10", "Open Source"],
    status: "Open Source Fork",
    year: "2026",
    category: "rust",
    links: {
      website: "",
      github: "https://github.com/caya8205-2/Shittim-Server",
    },
  },
  {
    num: "10",
    name: "Planify",
    desc: "AI project documentation app that generates structured software docs (PRD, SRS, user flows, architecture diagrams) from LLMs, with modular prompts, coin usage tracking, and PDF export.",
    tags: ["Node.js", "TypeScript", "Supabase", "LLM APIs", "REST API", "PDF Generation"],
    status: "Team Project",
    year: "2025",
    category: "ai",
    links: {
      website: "",
      github: "https://github.com/yudha556/planify",
    },
  },
  {
    num: "11",
    name: "Discord Bot",
    desc: "Modular Discord bot refactored from a 5.4k-line monolith. Features an AI persona with persistent memory, a conversation pipeline for LoRA/Unsloth fine-tuning, and a Spotify-backed music player.",
    tags: ["Node.js", "Discord.js", "Unsloth", "LoRA", "Groq API", "Spotify API"],
    status: "Personal",
    year: "2024",
    category: "ai",
    links: {
      website: "",
      github: "https://github.com/caya8205-2/bot-ditos",
    },
  },
];

type FilterKey = "all" | "cases" | "rust" | "web" | "ai";

const filters: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "cases", label: "Case studies" },
  { key: "rust", label: "Systems & CLI" },
  { key: "web", label: "Web & ERP" },
  { key: "ai", label: "AI & Agents" },
];

function countForFilter(key: FilterKey): number {
  if (key === "all") return projects.length;
  if (key === "cases") return projects.filter((p) => Boolean(p.caseStudy)).length;
  return projects.filter((p) => p.category === key).length;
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
  const onCaseStudy = (path?: string) => {
    if (path) _onCaseStudy(path);
  };
  const [filter, setFilter] = useState<FilterKey>("all");
  const [mode, setMode] = useState<"light" | "dark">(detectThemeMode);
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});
  const revealRef = useReveal<HTMLDivElement>();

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

  const visibleProjects = projects.filter((p) => {
    if (filter === "all") return true;
    if (filter === "cases") return Boolean(p.caseStudy);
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
              Eleven projects across Rust CLI tools, Tauri desktop software, multi-company ERP, local game server emulators, and AI tooling.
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
                <span className="filter-count num">{countForFilter(f.key)}</span>
              </button>
            ))}
          </div>
        </div>

        <div key={filter} className="panel-animate">
          {visualProjects.length > 0 && (
            <div className={`projects-grid projects-grid-${visualProjects.length}`}>
              {visualProjects.map((p, idx) => (
                <article
                  key={p.num}
                  className={`project-card ${idx === 0 && visualProjects.length % 2 === 1 ? "project-card--lead" : ""}`}
                >
                  <div
                    className="project-thumb"
                    data-slot={`project-${p.num}`}
                    data-kind="product"
                    data-alt={p.alt || p.name}
                  >
                    <img
                      src={p.image}
                      alt={p.alt || p.name}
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

                    <p className="project-desc">{p.desc}</p>

                    <ProjectTags
                      tags={p.tags}
                      mode={mode}
                      failedIcons={failedIcons}
                      onFail={markFailed}
                    />

                    <div className="project-links">
                      {p.caseStudy && (
                        <a
                          href={p.caseStudy}
                          className="project-link project-link--primary"
                          onClick={(event) => { event.preventDefault(); onCaseStudy(p.caseStudy); }}
                        >
                          Read case study
                        </a>
                      )}
                      {p.links?.website && (
                        <a href={p.links.website} target="_blank" rel="noreferrer" className="project-link">
                          Website
                        </a>
                      )}
                      {p.links?.github && (
                        <a href={p.links.github} target="_blank" rel="noreferrer" className="project-link">
                          GitHub
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {archiveProjects.length > 0 && (
            <div className="projects-archive">
              <h3 className="projects-archive-title">Engineering index</h3>
              <div className="ruled projects-rows">
                {archiveProjects.map((p, idx) => (
                  <article key={p.num} className="project-row">
                    <span className="project-num num">{String(idx + 1).padStart(2, "0")}</span>

                    <div className="project-row-main">
                      <div className="project-row-head">
                        <h4 className="project-row-name">{p.name}</h4>
                        <span className={`tag ${p.status.includes("Open Source") ? "tag--in" : "tag--out"}`}>{p.status}</span>
                        <span className="project-year num">{p.year}</span>
                      </div>
                      <p className="project-desc">{p.desc}</p>
                      <ProjectTags
                        tags={p.tags}
                        mode={mode}
                        failedIcons={failedIcons}
                        onFail={markFailed}
                      />
                    </div>

                    <div className="project-row-actions">
                      {p.caseStudy && (
                        <a
                          href={p.caseStudy}
                          className="project-link project-link--primary"
                          onClick={(event) => { event.preventDefault(); onCaseStudy(p.caseStudy); }}
                        >
                          Read case study
                        </a>
                      )}
                      {p.links?.website && (
                        <a href={p.links.website} target="_blank" rel="noreferrer" className="project-link">
                          Website
                        </a>
                      )}
                      {p.links?.github && (
                        <a href={p.links.github} target="_blank" rel="noreferrer" className="project-link">
                          GitHub
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
