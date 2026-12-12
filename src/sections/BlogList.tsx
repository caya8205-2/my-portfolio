import { useMemo, useState } from "react";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { estimateReadingMinutes } from "../lib/markdown";
import "./BlogList.css";

function formatPostDate(iso?: string): string {
  if (!iso) return "Draft";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function BlogList({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { data, loading, error, refresh } = usePortfolioData();
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string>("all");

  const publishedPosts = useMemo(
    () =>
      [...data.posts]
        .filter((p) => p.published)
        .sort((a, b) => {
          const timeA = a.published_at ? new Date(a.published_at).getTime() : 0;
          const timeB = b.published_at ? new Date(b.published_at).getTime() : 0;
          return timeB - timeA;
        }),
    [data.posts]
  );

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of publishedPosts) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries());
  }, [publishedPosts]);

  const normalized = query.trim().toLowerCase();
  const filteredPosts = useMemo(
    () =>
      publishedPosts.filter((post) => {
        const matchesTag = activeTag === "all" || post.tags.includes(activeTag);
        if (!matchesTag) return false;
        if (!normalized) return true;
        return (
          post.title.toLowerCase().includes(normalized) ||
          post.excerpt.toLowerCase().includes(normalized) ||
          post.tags.some((t) => t.toLowerCase().includes(normalized))
        );
      }),
    [publishedPosts, activeTag, normalized]
  );

  const handleNav = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <main id="main" className="blog-page">
      <div className="container">
        <div className="blog-nav-row">
          <a href="/" className="blog-back" onClick={(e) => handleNav(e, "/")}>
            Back to portfolio
          </a>
        </div>

        <header className="blog-header">
          <div className="section-head">
            <h1>Writing & engineering notes</h1>
            <p className="lead">
              Notes on Rust systems, local-first software, AI tooling, and architecture trade-offs.
            </p>
          </div>

          {publishedPosts.length > 0 && (
            <div className="blog-controls">
              <div className="blog-search">
                <label htmlFor="blog-search-input" className="blog-search-label">
                  Search articles
                </label>
                <input
                  id="blog-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title, topic, or tag…"
                  className="blog-search-input"
                />
              </div>

              {allTags.length > 0 && (
                <div className="blog-tags-filter" role="group" aria-label="Filter articles by tag">
                  <button
                    type="button"
                    aria-pressed={activeTag === "all"}
                    className={`filter-chip ${activeTag === "all" ? "tag tag--on" : "tag tag--out"}`}
                    onClick={() => setActiveTag("all")}
                  >
                    <span>All</span>
                    <span className="filter-count num">{publishedPosts.length}</span>
                  </button>
                  {allTags.map(([tag, count]) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={activeTag === tag}
                      className={`filter-chip ${activeTag === tag ? "tag tag--on" : "tag tag--out"}`}
                      onClick={() => setActiveTag(tag)}
                    >
                      <span>{tag}</span>
                      <span className="filter-count num">{count}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </header>

        {loading ? (
          <div className="ruled blog-loading" aria-busy="true" aria-label="Loading articles">
            {[0, 1, 2].map((item) => (
              <div key={item} className="blog-skeleton-row">
                <span className="blog-skeleton-line blog-skeleton-short" />
                <span className="blog-skeleton-line blog-skeleton-wide" />
                <span className="blog-skeleton-line blog-skeleton-mid" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="well blog-state-box" role="alert">
            <h2>Could not load blog posts</h2>
            <p>{error}</p>
            <button type="button" className="btn btn--quiet" onClick={() => void refresh()}>
              Retry
            </button>
          </div>
        ) : publishedPosts.length === 0 ? (
          <div className="well blog-state-box">
            <h2>No posts published yet</h2>
            <p>
              Writing and engineering notes will be published here soon.
            </p>
            <div className="blog-empty-actions">
              <a href="/#projects" className="btn btn--primary" onClick={(e) => handleNav(e, "/#projects")}>
                Browse projects
              </a>
            </div>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="well blog-state-box">
            <h2>No matching articles</h2>
            <p>No published posts match the current search or tag filter.</p>
            <button
              type="button"
              className="btn btn--quiet"
              onClick={() => {
                setQuery("");
                setActiveTag("all");
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="ruled blog-list panel-animate">
            {filteredPosts.map((post) => {
              const minutes = estimateReadingMinutes(post.content_md);
              const postHref = `/blog/${post.slug}`;
              return (
                <article key={post.id || post.slug} className="blog-row">
                  <div className="blog-row-meta">
                    <time className="blog-row-date num" dateTime={post.published_at || post.created_at || ""}>
                      {formatPostDate(post.published_at || post.created_at)}
                    </time>
                    <span className="tag tag--out num">{minutes} min read</span>
                  </div>

                  <div className="blog-row-body">
                    <h2 className="blog-row-title">
                      <a href={postHref} onClick={(e) => handleNav(e, postHref)}>
                        {post.title}
                      </a>
                    </h2>
                    {post.excerpt && <p className="blog-row-excerpt">{post.excerpt}</p>}
                    {post.tags.length > 0 && (
                      <div className="blog-row-tags">
                        {post.tags.map((tag) => (
                          <span key={tag} className="tag tag--out">{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="blog-row-action">
                    <a href={postHref} className="project-link project-link--primary" onClick={(e) => handleNav(e, postHref)}>
                      Read article
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
