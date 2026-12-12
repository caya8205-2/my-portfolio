import { useEffect, useState } from "react";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { useReveal } from "../hooks/useReveal";
import { SkillItem } from "../types/cms";
import "./Skills.css";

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
  const { data } = usePortfolioData();
  const { heading, lead, sections: skillSections } = data.settings.skills;
  const totalToolCount = skillSections.reduce((sum, sec) => sum + sec.items.length, 0);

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
              <h2>{heading}</h2>
              <p className="lead">{lead}</p>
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
