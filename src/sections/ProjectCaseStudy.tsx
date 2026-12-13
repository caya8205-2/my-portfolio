import { useEffect, useRef, useState } from "react";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { CaseStudyShowcase } from "../types/cms";
import "./ProjectCaseStudy.css";

type Screenshot = { src: string; alt: string };
type Preview = { images: Screenshot[]; index: number };

export default function ProjectCaseStudy({ slug, onBack }: { slug: string; onBack?: () => void }) {
  const { data } = usePortfolioData();
  const project = data.caseStudies[slug];
  const [preview, setPreview] = useState<Preview | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const openPreview = (images: Screenshot[], index: number) => setPreview({ images, index });
  const movePreview = (direction: number) => setPreview((current) => {
    if (!current) return current;
    return { ...current, index: (current.index + direction + current.images.length) % current.images.length };
  });

  useEffect(() => {
    if (!preview) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreview(null);
      if (event.key === "ArrowLeft" && preview.images.length > 1) movePreview(-1);
      if (event.key === "ArrowRight" && preview.images.length > 1) movePreview(1);
    };

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [preview]);

  useEffect(() => {
    previewRef.current?.scrollTo({ top: 0, left: 0 });
  }, [preview?.index]);

  const handleBack = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onBack) return;
    event.preventDefault();
    onBack();
  };

  if (!project || !project.published) {
    return (
      <main id="main" className="case-study case-study-missing">
        <div className="container case-study-inner">
          <h1>That project is not in the archive.</h1>
          <p className="lead">Case study route “{slug}” was not found.</p>
          <div className="case-actions">
            <a href="/#projects" className="btn btn--primary" onClick={handleBack}>Back to projects</a>
          </div>
        </div>
      </main>
    );
  }

  const standardImages = (project.images ?? []).filter((img) => Boolean(img.src?.trim()));
  const validShowcases = (project.showcases ?? []).filter((sc) =>
    (sc.images ?? []).some((img) => Boolean(img.src?.trim()))
  );

  return (
    <main id="main" className="case-study">
      <div className="container case-study-inner">
        <div className="case-nav-row">
          <a href="/#projects" className="case-back" onClick={handleBack}>All projects</a>
        </div>

        <header className="case-hero">
          <div className="case-hero-main">
            <h1>{project.name}</h1>
            <p className="lead case-summary">{project.summary}</p>
          </div>

          <dl className="case-facts">
            <div><dt>Scope</dt><dd>{project.eyebrow}</dd></div>
            <div><dt>Contribution</dt><dd>{project.role}</dd></div>
            <div><dt>Released</dt><dd className="num">{project.year}</dd></div>
          </dl>
        </header>

        {standardImages.length > 0 && (
          <section className="case-images" aria-label={`${project.name} screenshots`}>
            {standardImages.map((image, index) => (
              <figure key={`${image.src}-${index}`} className={index === 0 ? "case-image case-image-featured" : "case-image"}>
                <button
                  type="button"
                  className="case-image-open"
                  onClick={() => openPreview(standardImages, index)}
                  aria-label={`Open full preview: ${image.alt}`}
                >
                  <div className="case-image-slot" data-slot={`case-${slug}-${index}`} data-kind="product" data-alt={image.alt}>
                    <img src={image.src} alt={image.alt} width={1600} height={1000} />
                  </div>
                  <span className="case-preview-badge">View full preview</span>
                </button>
                <figcaption>
                  <span className="case-fig-num num">{String(index + 1).padStart(2, "0")}</span>
                  <span>{image.caption}</span>
                </figcaption>
              </figure>
            ))}
          </section>
        )}

        {validShowcases.length > 0 && (
          <ShowcaseGallery projectName={project.name} showcases={validShowcases} onPreview={openPreview} />
        )}

        <section className="case-notes" aria-label="Architecture notes">
          <article className="case-note">
            <h2>The problem</h2>
            <p>{project.challenge}</p>
          </article>
          <article className="case-note">
            <h2>The system</h2>
            <p>{project.approach}</p>
          </article>
          <article className="case-note">
            <h2>The result</h2>
            <p>{project.outcome}</p>
          </article>
        </section>

        <section className="case-stack">
          <h2>Built with</h2>
          <div className="case-stack-list">
            {project.stack.map((item) => <span key={item} className="tag tag--out">{item}</span>)}
          </div>
        </section>

        {project.links && project.links.length > 0 && (
          <div className="case-actions">
            {project.links.map((link, idx) => (
              <a
                key={`${link.href}-${idx}`}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className={idx === 0 ? "btn btn--primary" : "btn btn--quiet"}
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </div>

      {preview && (
        <div
          ref={previewRef}
          className="preview-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={preview.images[preview.index].alt}
          onClick={(event) => {
            if (event.target === event.currentTarget) setPreview(null);
          }}
        >
          <button
            type="button"
            className="preview-lightbox-close"
            onClick={() => setPreview(null)}
            aria-label="Close full preview"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          {preview.images.length > 1 && (
            <button
              type="button"
              className="preview-lightbox-arrow preview-lightbox-prev"
              onClick={(event) => { event.stopPropagation(); movePreview(-1); }}
              aria-label="Previous preview"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}

          <img
            src={preview.images[preview.index].src}
            alt={preview.images[preview.index].alt}
            onClick={(event) => event.stopPropagation()}
          />

          {preview.images.length > 1 && (
            <button
              type="button"
              className="preview-lightbox-arrow preview-lightbox-next"
              onClick={(event) => { event.stopPropagation(); movePreview(1); }}
              aria-label="Next preview"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          )}
        </div>
      )}
    </main>
  );
}

function ShowcaseGallery({
  projectName,
  showcases,
  onPreview,
}: {
  projectName: string;
  showcases: CaseStudyShowcase[];
  onPreview: (images: Screenshot[], index: number) => void;
}) {
  return (
    <section className="showcase-grid" aria-label={`${projectName} product showcase`}>
      {showcases.map((showcase, index) => (
        <ShowcaseCard key={`${showcase.title}-${index}`} showcase={showcase} number={index + 1} onPreview={onPreview} />
      ))}
    </section>
  );
}

function ShowcaseCard({
  showcase,
  number,
  onPreview,
}: {
  showcase: CaseStudyShowcase;
  number: number;
  onPreview: (images: Screenshot[], index: number) => void;
}) {
  const [active, setActive] = useState(0);
  const safeImages = (showcase.images ?? []).filter((img) => Boolean(img.src?.trim()));
  const hasMultipleImages = safeImages.length > 1;
  const image = safeImages[active] || safeImages[0];
  const move = (direction: number) => setActive((current) => (current + direction + safeImages.length) % safeImages.length);

  if (!image) return null;

  return (
    <article className={`showcase-card ${showcase.featured ? "showcase-card-featured" : ""}`}>
      <div className={`showcase-carousel ${hasMultipleImages ? "showcase-carousel-multiple" : ""}`}>
        <button
          type="button"
          className="showcase-image-open"
          onClick={() => onPreview(safeImages, active)}
          aria-label={`Open full preview: ${image.alt}`}
        >
          <div className="showcase-image-slot" data-slot={`showcase-${number}`} data-kind="product" data-alt={image.alt}>
            <img src={image.src} alt={image.alt} width={1600} height={1000} />
          </div>
          <span className="case-preview-badge">View full preview</span>
        </button>

        {hasMultipleImages && (
          <div className="showcase-controls">
            <button
              type="button"
              className="showcase-arrow showcase-arrow-prev"
              onClick={() => move(-1)}
              aria-label={`Previous ${showcase.title} screen`}
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <div className="showcase-dots" aria-label={`${showcase.title} screenshots`}>
              {safeImages.map((shot, index) => (
                <button
                  key={`${shot.src}-${index}`}
                  type="button"
                  onClick={() => setActive(index)}
                  className={index === active ? "active" : ""}
                  aria-label={`Show screen ${index + 1}`}
                />
              ))}
            </div>
            <button
              type="button"
              className="showcase-arrow showcase-arrow-next"
              onClick={() => move(1)}
              aria-label={`Next ${showcase.title} screen`}
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div className="showcase-copy">
        <span className="showcase-num num">{String(number).padStart(2, "0")}</span>
        <div className="showcase-text">
          <h2>{showcase.title}</h2>
          <p>{showcase.description}</p>
        </div>
        {hasMultipleImages && (
          <small className="num">
            {String(active + 1).padStart(2, "0")} / {String(safeImages.length).padStart(2, "0")}
          </small>
        )}
      </div>
    </article>
  );
}
