import { useState } from "react";
import "./Hero.css";

type FeaturedBuild = {
  id: string;
  name: string;
  summary: string;
  image: string;
  alt: string;
  caseStudy: string;
};

const featuredBuilds: FeaturedBuild[] = [
  {
    id: "noctune",
    name: "Noctune",
    summary: "Local-first desktop music player built with Tauri, Rust, and React.",
    image: "/noctune/noctune-full-player.webp",
    alt: "Noctune desktop music player interface showing playback, queue, and track context",
    caseStudy: "/projects/noctune",
  },
  {
    id: "pockt",
    name: "Pockt",
    summary: "Self-hosted finance app tracking spendable cash with an MCP server for AI agents.",
    image: "/pockt/dashboard-light.webp",
    alt: "Pockt personal finance dashboard showing net disposable cash and timeline",
    caseStudy: "/projects/pockt",
  },
  {
    id: "erp-tumbuh",
    name: "ERP Tumbuh",
    summary: "Multi-company Laravel ERP with per-company financial books and audit trails.",
    image: "/erp-tumbuh/erp-setup-dashboard.webp",
    alt: "ERP Tumbuh setup dashboard showing operational readiness and shortcuts",
    caseStudy: "/projects/erp-tumbuh",
  },
  {
    id: "ferrum-scan",
    name: "ferrum-scan",
    summary: "Multithreaded Rust CLI that scans repositories for LOC, duplicates, and Git health.",
    image: "/ferrum-scan/ferrum-scan-demo.webp",
    alt: "ferrum-scan CLI output displaying parallel file counts and lines of code breakdown",
    caseStudy: "/projects/ferrum-scan",
  },
];

export default function Hero({ onCaseStudy }: { onCaseStudy?: (path: string) => void }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = featuredBuilds[activeIndex];

  const openBuild = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onCaseStudy) return;
    event.preventDefault();
    onCaseStudy(path);
  };

  return (
    <section className="hero" id="hero">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-copy">
            <h1 className="hero-name">Heryana Romansyah{"\u00A0"}P.</h1>

            <p className="lead hero-lead">
              I build Rust tools, desktop apps, and web systems at Banyumedia.
            </p>

            <div className="hero-actions">
              <a href="#contact" className="btn btn--primary">
                Contact me
              </a>
              <a
                href="/CV-Heryana-Romansyah.pdf"
                download="CV-Heryana-Romansyah.pdf"
                className="btn btn--quiet"
                target="_blank"
                rel="noreferrer"
              >
                Download CV
              </a>
            </div>

            <div className="hero-meta-row" aria-label="Availability and location">
              <span className="tag tag--in" role="status">Open to remote</span>
              <span className="hero-location">Yogyakarta, ID</span>
            </div>
          </div>

          <div className="hero-stage">
            <div className="hero-tabs" role="tablist" aria-label="Featured builds">
              {featuredBuilds.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-controls="hero-stage-panel"
                  id={`hero-tab-${item.id}`}
                  className={`hero-tab ${idx === activeIndex ? "is-active" : ""}`}
                  onClick={() => setActiveIndex(idx)}
                >
                  <span className="hero-tab-num num">{String(idx + 1).padStart(2, "0")}</span>
                  <span>{item.name}</span>
                </button>
              ))}
            </div>

            <div
              key={active.id}
              id="hero-stage-panel"
              role="tabpanel"
              aria-labelledby={`hero-tab-${active.id}`}
              className="hero-stage-panel panel-animate"
            >
              <div
                className="hero-stage-frame"
                data-slot="hero"
                data-kind="product"
                data-alt={active.alt}
              >
                <img
                  src={active.image}
                  alt={active.alt}
                  width={1600}
                  height={1000}
                  {...({ fetchpriority: "high" } as Record<string, string>)}
                />
              </div>

              <div className="hero-stage-caption">
                <div className="hero-stage-info">
                  <span className="hero-stage-name">{active.name}</span>
                  <span className="hero-stage-summary">{active.summary}</span>
                </div>
                <a
                  href={active.caseStudy}
                  className="hero-stage-link"
                  onClick={(event) => openBuild(event, active.caseStudy)}
                >
                  Read case study
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
