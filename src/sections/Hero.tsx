import { useState } from "react";
import { usePortfolioData } from "../context/PortfolioDataContext";
import "./Hero.css";

type FeaturedBuild = {
  id: string;
  name: string;
  summary: string;
  image: string;
  alt: string;
  caseStudy?: string;
};

export default function Hero({ onCaseStudy }: { onCaseStudy?: (path: string) => void }) {
  const { data } = usePortfolioData();
  const { hero } = data.settings;
  const [activeIndex, setActiveIndex] = useState(0);

  const publishedWithImage = [...data.projects]
    .filter((p) => p.published && Boolean(p.image))
    .sort((a, b) => a.sort_order - b.sort_order);

  const featuredSource = publishedWithImage.filter((p) => p.featured);
  const buildsSource = featuredSource.length > 0 ? featuredSource : publishedWithImage;

  const featuredBuilds: FeaturedBuild[] = buildsSource.slice(0, 6).map((p) => ({
    id: p.slug,
    name: p.name,
    summary: p.featured_summary || p.description,
    image: p.image || "",
    alt: p.image_alt || p.name,
    caseStudy: p.case_study_slug ? `/projects/${p.case_study_slug}` : undefined,
  }));

  const safeIndex = activeIndex < featuredBuilds.length ? activeIndex : 0;
  const active = featuredBuilds[safeIndex];

  const openBuild = (event: React.MouseEvent<HTMLAnchorElement>, path?: string) => {
    if (!onCaseStudy || !path) return;
    event.preventDefault();
    onCaseStudy(path);
  };

  return (
    <section className="hero" id="hero">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-copy">
            <h1 className="hero-name">{hero.name}</h1>

            <p className="lead hero-lead">{hero.lead}</p>

            <div className="hero-actions">
              <a href={hero.ctaHref || "#contact"} className="btn btn--primary">
                {hero.ctaLabel || "Contact me"}
              </a>
              {hero.cvUrl && (
                <a
                  href={hero.cvUrl}
                  download="CV-Heryana-Romansyah.pdf"
                  className="btn btn--quiet"
                  target="_blank"
                  rel="noreferrer"
                >
                  {hero.cvLabel || "Download CV"}
                </a>
              )}
            </div>

            <div className="hero-meta-row" aria-label="Availability and location">
              <span className="tag tag--in" role="status">{hero.availability}</span>
              <span className="hero-location">{hero.location}</span>
            </div>
          </div>

          {active && (
            <div className="hero-stage">
              <div className="hero-tabs" role="tablist" aria-label="Featured builds">
                {featuredBuilds.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIndex}
                    aria-controls="hero-stage-panel"
                    id={`hero-tab-${item.id}`}
                    className={`hero-tab ${idx === safeIndex ? "is-active" : ""}`}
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
                  {active.caseStudy && (
                    <a
                      href={active.caseStudy}
                      className="hero-stage-link"
                      onClick={(event) => openBuild(event, active.caseStudy)}
                    >
                      Read case study
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
