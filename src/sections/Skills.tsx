import { useEffect, useState } from "react";
import { useReveal } from "../hooks/useReveal";
import "./Skills.css";

type SkillItem = {
  name: string;
  slug?: string;
  colorLight?: string;
  colorDark?: string;
  src?: string;
  localSrc?: string;
  localDarkSrc?: string;
  monogram: string;
};

const skillSections: { category: string; items: SkillItem[] }[] = [
  {
    category: "Fullstack",
    items: [
      { name: "TypeScript", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg", monogram: "TS" },
      { name: "Bun", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/bun/bun-original.svg", monogram: "BN" },
      { name: "Laravel", slug: "laravel", colorLight: "FF2D20", colorDark: "FF453A", monogram: "LV" },
      { name: "Svelte", slug: "svelte", colorLight: "FF3E00", colorDark: "FF5C29", monogram: "SV" },
      { name: "pnpm", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pnpm/pnpm-original.svg", monogram: "PN" },
      { name: "Turborepo", slug: "turborepo", colorLight: "DC2626", colorDark: "F87171", monogram: "TR" },
    ],
  },
  {
    category: "Frontend",
    items: [
      { name: "React", slug: "react", colorLight: "0284C7", colorDark: "61DAFB", monogram: "RE" },
      { name: "Vite", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vitejs/vitejs-original.svg", monogram: "VT" },
      { name: "Tailwind CSS", slug: "tailwindcss", colorLight: "0284C7", colorDark: "38BDF8", monogram: "TW" },
      { name: "HugeIcons", localSrc: "/logos/hugeicons.png", monogram: "HI" },
    ],
  },
  {
    category: "Backend",
    items: [
      { name: "Node.js", slug: "nodedotjs", colorLight: "3E7E2E", colorDark: "6CC05A", monogram: "ND" },
      { name: "Rust", slug: "rust", colorLight: "161616", colorDark: "DEA584", monogram: "RS" },
      { name: "PHP", slug: "php", colorLight: "4F5696", colorDark: "8C94D4", monogram: "PH" },
    ],
  },
  {
    category: "Systems",
    items: [
      { name: "Fastify", slug: "fastify", colorLight: "161616", colorDark: "F4F4F5", monogram: "FY" },
      { name: "Express", slug: "express", colorLight: "161616", colorDark: "F4F4F5", monogram: "EX" },
      { name: "Docker", slug: "docker", colorLight: "1D63ED", colorDark: "38BDF8", monogram: "DK" },
      { name: "PostgreSQL", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg", monogram: "PG" },
      { name: "SQLite", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/sqlite/sqlite-original.svg", monogram: "SQ" },
      { name: "MySQL", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg", monogram: "MY" },
      { name: "REST API", localSrc: "/logos/rest-api.svg", monogram: "{}" },
      { name: "Redis", slug: "redis", colorLight: "DC2626", colorDark: "F87171", monogram: "RD" },
    ],
  },
  {
    category: "Desktop & Mobile",
    items: [
      { name: "Tauri", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tauri/tauri-original.svg", monogram: "TA" },
      { name: "Electron", slug: "electron", colorLight: "2B6CB0", colorDark: "7DD3FC", monogram: "EL" },
      { name: "Flutter", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/flutter/flutter-original.svg", monogram: "FL" },
      { name: "Dart", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/dart/dart-original.svg", monogram: "DT" },
      { name: "Capacitor", slug: "capacitor", colorLight: "0284C7", colorDark: "38BDF8", monogram: "CP" },
    ],
  },
  {
    category: "AI",
    items: [
      { name: "Hermes", localSrc: "/logos/hermes.png", localDarkSrc: "/logos/hermes-dark.png", monogram: "HM" },
      { name: "OpenClaw", localSrc: "/logos/openclaw.svg", monogram: "OC" },
      { name: "Google Colab", localSrc: "/logos/colab.svg", monogram: "GC" },
      { name: "Python", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg", monogram: "PY" },
      { name: "Jupyter Notebook", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/jupyter/jupyter-original.svg", monogram: "JP" },
      { name: "Unsloth", localSrc: "/logos/unsloth.png", monogram: "US" },
      { name: "Heretic", localSrc: "/logos/heretic.png?v=2", monogram: "HT" },
      { name: "Hugging Face", localSrc: "/logos/huggingface.svg", monogram: "HF" },
      { name: "Llama.cpp", localSrc: "/logos/llamacpp.png", monogram: "LC" },
      { name: "A1111", localSrc: "/logos/a1111.svg", monogram: "A1" },
      { name: "ComfyUI", localSrc: "/logos/comfyui.svg", monogram: "CF" },
    ],
  },
  {
    category: "Tooling",
    items: [
      { name: "Git", slug: "git", colorLight: "D93F21", colorDark: "F97316", monogram: "GT" },
      { name: "Linux", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/linux/linux-original.svg", monogram: "LX" },
      { name: "VS Code", localSrc: "/logos/vscode.svg", monogram: "VS" },
      { name: "WSL 2", localSrc: "/logos/wsl.svg", monogram: "WS" },
      { name: "Nginx", slug: "nginx", colorLight: "008030", colorDark: "4ADE80", monogram: "NX" },
      { name: "Apache", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/apache/apache-original.svg", monogram: "AP" },
      { name: "Laragon", localSrc: "/logos/laragon.svg", monogram: "LG" },
      { name: "XAMPP", slug: "xampp", colorLight: "FB7A24", colorDark: "FB923C", monogram: "XM" },
    ],
  },
];

const totalToolCount = skillSections.reduce((sum, sec) => sum + sec.items.length, 0);

function detectThemeMode(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  const attr = document.documentElement.dataset.mode;
  if (attr === "light" || attr === "dark") return attr;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

function SkillLogo({
  item,
  mode,
  failed,
  onFail,
}: {
  item: SkillItem;
  mode: "light" | "dark";
  failed: boolean;
  onFail: (name: string) => void;
}) {
  if (!failed) {
    const local =
      mode === "dark" && item.localDarkSrc ? item.localDarkSrc : item.localSrc;
    const directSrc = local ?? item.src;
    if (directSrc) {
      return (
        <img
          src={directSrc}
          alt=""
          width={18}
          height={18}
          className="skill-icon"
          onError={() => onFail(item.name)}
        />
      );
    }
    if (item.slug) {
      const color = mode === "dark" ? item.colorDark : item.colorLight;
      const src = color
        ? `https://cdn.simpleicons.org/${item.slug}/${color}`
        : `https://cdn.simpleicons.org/${item.slug}`;
      return (
        <img
          src={src}
          alt=""
          width={18}
          height={18}
          className="skill-icon"
          onError={() => onFail(item.name)}
        />
      );
    }
  }

  return (
    <span className="skill-monogram" aria-hidden="true">
      {item.monogram}
    </span>
  );
}

export default function Skills() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"light" | "dark">(detectThemeMode);
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});
  const revealRef = useReveal<HTMLDivElement>();
  const normalized = query.trim().toLowerCase();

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

  const markFailed = (name: string) => {
    setFailedIcons((prev) => (prev[name] ? prev : { ...prev, [name]: true }));
  };

  const filteredSections = skillSections
    .map((sec) => ({
      category: sec.category,
      items: normalized
        ? sec.items.filter(
            (item) =>
              item.name.toLowerCase().includes(normalized) ||
              sec.category.toLowerCase().includes(normalized)
          )
        : sec.items,
    }))
    .filter((sec) => sec.items.length > 0);

  const visibleToolCount = filteredSections.reduce((sum, sec) => sum + sec.items.length, 0);

  return (
    <section className="skills section-pad-s" id="skills">
      <div className="container">
        <div ref={revealRef} data-reveal="" className="skills-layout">
          <div className="skills-intro">
            <div className="section-head">
              <h2>Tools and technologies</h2>
              <p className="lead">
                Languages, frameworks, databases, and local AI tools I use day to day.
              </p>
            </div>

            <div className="skills-search">
              <label htmlFor="skills-filter-input" className="skills-search-label">
                Filter stack
              </label>
              <input
                id="skills-filter-input"
                name="skills-filter"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type Rust, Laravel, Tauri…"
                className="skills-search-input"
              />
              <p className="skills-count num" aria-live="polite">
                Showing {visibleToolCount} of {totalToolCount} tools
              </p>
            </div>
          </div>

          <div className="skills-catalogue">
            {filteredSections.length > 0 ? (
              <div className="ruled skills-rows">
                {filteredSections.map((section) => (
                  <div key={section.category} className="skill-row">
                    <h3 className="skill-row-title">{section.category}</h3>
                    <ul className="skill-items">
                      {section.items.map((item) => {
                        const isMatch = Boolean(normalized && item.name.toLowerCase().includes(normalized));
                        return (
                          <li key={item.name} className={`skill-item ${isMatch ? "skill-item--match" : ""}`}>
                            <SkillLogo
                              item={item}
                              mode={mode}
                              failed={Boolean(failedIcons[item.name])}
                              onFail={markFailed}
                            />
                            <span>{item.name}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="well skills-empty">
                <p>No tools match “{query.trim()}”.</p>
                <button type="button" className="btn btn--quiet" onClick={() => setQuery("")}>
                  Reset filter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
