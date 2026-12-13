import { useEffect, useMemo, useRef, useState } from "react";
import { usePortfolioData } from "../context/PortfolioDataContext";
import {
  estimateReadingMinutes,
  extractMarkdownHeadings,
  renderMarkdown,
} from "../lib/markdown";
import { BlogCoverImage } from "../types/cms";
import "./BlogPost.css";

function formatPostDate(iso?: string): string {
  if (!iso) return "Draft";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getCoverGallery(
  coverImages?: BlogCoverImage[],
  legacyImage?: string,
  legacyAlt?: string,
  fallbackTitle?: string
): BlogCoverImage[] {
  const fromArray = (coverImages ?? []).filter((img) => Boolean(img.src?.trim()));
  if (fromArray.length > 0) return fromArray;
  if (legacyImage?.trim()) {
    return [
      {
        src: legacyImage.trim(),
        alt: legacyAlt?.trim() || fallbackTitle || "",
        caption: legacyAlt?.trim() || undefined,
      },
    ];
  }
  return [];
}

export default function BlogPost({
  slug,
  onNavigate,
}: {
  slug: string;
  onNavigate: (path: string) => void;
}) {
  const { data, loading, error, refresh } = usePortfolioData();
  const post = data.posts.find((p) => p.slug === slug && p.published);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);

  const coverGallery = post
    ? getCoverGallery(post.cover_images, post.cover_image, post.cover_alt, post.title)
    : [];
  const headings = useMemo(
    () => (post ? extractMarkdownHeadings(post.content_md) : []),
    [post]
  );
  const [activeHeadingId, setActiveHeadingId] = useState<string>("");

  const moveLightbox = (delta: number) => {
    setLightboxIndex((curr) => {
      if (curr === null || coverGallery.length === 0) return curr;
      return (curr + delta + coverGallery.length) % coverGallery.length;
    });
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxIndex(null);
      if (event.key === "ArrowLeft" && coverGallery.length > 1) moveLightbox(-1);
      if (event.key === "ArrowRight" && coverGallery.length > 1) moveLightbox(1);
    };
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, coverGallery.length]);

  useEffect(() => {
    lightboxRef.current?.scrollTo({ top: 0, left: 0 });
  }, [lightboxIndex]);

  useEffect(() => {
    setActiveHeadingId(headings[0]?.id ?? "");
    if (headings.length === 0) return;

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: "-96px 0px -65% 0px", threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  const handleNav = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    event.preventDefault();
    onNavigate(path);
  };

  if (loading) {
    return (
      <main id="main" className="blog-post-page" aria-busy="true">
        <div className="container blog-post-inner">
          <div className="blog-post-skeleton">
            <span className="blog-skeleton-line blog-skeleton-short" />
            <span className="blog-skeleton-line blog-skeleton-wide" />
            <span className="blog-skeleton-line blog-skeleton-mid" />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main id="main" className="blog-post-page">
        <div className="container blog-post-inner">
          <div className="well blog-state-box" role="alert">
            <h1>Could not load article</h1>
            <p>{error}</p>
            <div className="blog-empty-actions">
              <button type="button" className="btn btn--primary" onClick={() => void refresh()}>
                Retry
              </button>
              <a href="/blog" className="btn btn--quiet" onClick={(e) => handleNav(e, "/blog")}>
                Back to blog
              </a>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!post) {
    return (
      <main id="main" className="blog-post-page">
        <div className="container blog-post-inner">
          <h1>Article not found.</h1>
          <p className="lead">Post “{slug}” is either unpublished or does not exist.</p>
          <div className="blog-empty-actions">
            <a href="/blog" className="btn btn--primary" onClick={(e) => handleNav(e, "/blog")}>
              All articles
            </a>
          </div>
        </div>
      </main>
    );
  }

  const minutes = estimateReadingMinutes(post.content_md);
  const activeLightboxImage =
    lightboxIndex !== null ? coverGallery[lightboxIndex] : undefined;

  return (
    <main id="main" className="blog-post-page">
      <article className="container blog-post-inner">
        <div className="blog-post-nav">
          <a href="/blog" className="blog-back" onClick={(e) => handleNav(e, "/blog")}>
            All articles
          </a>
        </div>

        <header className="blog-post-header">
          <div className="blog-post-meta">
            <time className="num" dateTime={post.published_at || post.created_at || ""}>
              {formatPostDate(post.published_at || post.created_at)}
            </time>
            <span className="tag tag--out num">{minutes} min read</span>
            {post.tags.map((tag) => (
              <span key={tag} className="tag tag--out">{tag}</span>
            ))}
          </div>

          <h1 className="blog-post-title">{post.title}</h1>
          {post.excerpt && <p className="lead blog-post-excerpt">{post.excerpt}</p>}
        </header>

        {coverGallery.length === 1 ? (
          <figure className="blog-post-cover">
            <button
              type="button"
              className="blog-cover-open"
              onClick={() => setLightboxIndex(0)}
              aria-label={`Open full preview: ${coverGallery[0].alt || post.title}`}
            >
              <img
                src={coverGallery[0].src}
                alt={coverGallery[0].alt || post.title}
                width={1600}
                height={900}
              />
              <span className="case-preview-badge">View full preview</span>
            </button>
            {(coverGallery[0].caption || coverGallery[0].alt) && (
              <figcaption>{coverGallery[0].caption || coverGallery[0].alt}</figcaption>
            )}
          </figure>
        ) : coverGallery.length >= 2 ? (
          <section className="blog-cover-gallery" aria-label={`${post.title} screenshots`}>
            {coverGallery.map((img, idx) => {
              const spanFull = coverGallery.length % 2 === 1 && idx === 0;
              return (
                <figure
                  key={`${img.src}-${idx}`}
                  className={`blog-gallery-item${spanFull ? " blog-gallery-item--full" : ""}`}
                >
                  <button
                    type="button"
                    className="blog-cover-open"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Open full preview: ${img.alt || img.caption || post.title}`}
                  >
                    <img
                      src={img.src}
                      alt={img.alt || img.caption || post.title}
                      width={1600}
                      height={1000}
                    />
                    <span className="case-preview-badge">View full preview</span>
                  </button>
                  {(img.caption || img.alt) && (
                    <figcaption>
                      <span className="blog-fig-num num">{String(idx + 1).padStart(2, "0")}</span>
                      <span>{img.caption || img.alt}</span>
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </section>
        ) : null}

        {headings.length > 0 ? (
          <div className="blog-article-layout">
            <aside className="blog-toc-col">
              <nav className="blog-toc" aria-labelledby="blog-toc-heading">
                <p id="blog-toc-heading" className="blog-toc-title">
                  On this page
                </p>
                <ol className="blog-toc-list">
                  {headings.map((heading, idx) => {
                    const isActive = activeHeadingId === heading.id;
                    return (
                      <li key={heading.id}>
                        <a
                          href={`#${heading.id}`}
                          className={`blog-toc-link${isActive ? " blog-toc-link--active" : ""}`}
                          aria-current={isActive ? "location" : undefined}
                          onClick={() => setActiveHeadingId(heading.id)}
                        >
                          <span className="blog-toc-num num">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span>{heading.text}</span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </aside>

            <div className="blog-prose">{renderMarkdown(post.content_md)}</div>
          </div>
        ) : (
          <div className="blog-article-layout blog-article-layout--single">
            <div className="blog-prose">{renderMarkdown(post.content_md)}</div>
          </div>
        )}

        <footer className="blog-post-footer">
          <a href="/blog" className="btn btn--quiet" onClick={(e) => handleNav(e, "/blog")}>
            Back to all articles
          </a>
          <a href="/#projects" className="btn btn--quiet" onClick={(e) => handleNav(e, "/#projects")}>
            View projects
          </a>
        </footer>
      </article>

      {activeLightboxImage && (
        <div
          ref={lightboxRef}
          className="preview-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxImage.alt || activeLightboxImage.caption || post.title}
          onClick={(event) => {
            if (event.target === event.currentTarget) setLightboxIndex(null);
          }}
        >
          <button
            type="button"
            className="preview-lightbox-close"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close full preview"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          {coverGallery.length > 1 && (
            <button
              type="button"
              className="preview-lightbox-arrow preview-lightbox-prev"
              onClick={(event) => {
                event.stopPropagation();
                moveLightbox(-1);
              }}
              aria-label="Previous image"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}

          <figure className="blog-lightbox-figure" onClick={(event) => event.stopPropagation()}>
            <img
              src={activeLightboxImage.src}
              alt={activeLightboxImage.alt || activeLightboxImage.caption || post.title}
            />
            {(activeLightboxImage.caption || activeLightboxImage.alt) && (
              <figcaption className="blog-lightbox-caption">
                {activeLightboxImage.caption || activeLightboxImage.alt}
              </figcaption>
            )}
          </figure>

          {coverGallery.length > 1 && (
            <button
              type="button"
              className="preview-lightbox-arrow preview-lightbox-next"
              onClick={(event) => {
                event.stopPropagation();
                moveLightbox(1);
              }}
              aria-label="Next image"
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
