import { useCallback, useEffect, useState } from "react";
import { useReveal } from "../hooks/useReveal";
import "./GitActivity.css";

interface Commit {
  id: string;
  repo: string;
  message: string;
  date: string;
  url: string;
}

interface Star {
  id: number;
  name: string;
  desc: string;
  url: string;
  language: string;
}

export default function GitActivity() {
  const [commits, setCommits] = useState<Commit[]>([]);
  const [stars, setStars] = useState<Star[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const revealRef = useReveal<HTMLDivElement>();

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const username = "caya8205-2";
      const [eventsRes, starsRes] = await Promise.all([
        fetch(`https://api.github.com/users/${username}/events/public`),
        fetch(`https://api.github.com/users/${username}/starred`),
      ]);

      if (!eventsRes.ok || !starsRes.ok) {
        throw new Error(`GitHub API returned ${eventsRes.status}/${starsRes.status}`);
      }

      const [eventsData, starsData] = await Promise.all([
        eventsRes.json(),
        starsRes.json(),
      ]);

      let pushEvents: Commit[] = [];
      if (Array.isArray(eventsData)) {
        pushEvents = eventsData
          .filter((e: any) => e.type === "PushEvent")
          .slice(0, 5)
          .map((e: any) => ({
            id: e.id,
            repo: e.repo?.name || "Unknown Repo",
            message: e.payload?.commits?.[0]?.message || "Pushed changes",
            date: new Date(e.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
            url: e.repo?.name ? `https://github.com/${e.repo.name}/commit/${e.payload?.head}` : "#",
          }));
      }

      let starredRepos: Star[] = [];
      if (Array.isArray(starsData)) {
        starredRepos = starsData.slice(0, 5).map((s: any) => ({
          id: s.id,
          name: s.full_name,
          desc: s.description || "No description provided.",
          url: s.html_url,
          language: s.language,
        }));
      }

      setCommits(pushEvents);
      setStars(starredRepos);
    } catch (err) {
      console.error("Failed to fetch GitHub data:", err);
      setError("Could not load live GitHub activity right now (rate limit or network error).");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <section className="git-activity section-pad-s" id="activity">
      <div className="container">
        <div ref={revealRef} data-reveal="">
          <div className="section-head git-activity-head">
            <h2>Recent GitHub activity</h2>
            <p className="lead">Live public commits and starred repositories from @caya8205-2.</p>
          </div>

          {error ? (
            <div className="well git-error" role="alert">
              <p>{error}</p>
              <div className="git-error-actions">
                <button type="button" className="btn btn--quiet" onClick={fetchData}>
                  Try again
                </button>
                <a
                  href="https://github.com/caya8205-2"
                  target="_blank"
                  rel="noreferrer"
                  className="git-profile-link"
                >
                  Open @caya8205-2 on GitHub
                </a>
              </div>
            </div>
          ) : (
            <div className="git-grid">
              <div className="git-group">
                <h3 className="group-title">Latest commits</h3>

                {loading ? (
                  <div className="loading-skeleton" role="status">Fetching public commits…</div>
                ) : commits.length > 0 ? (
                  <div className="ruled commit-list">
                    {commits.map((c) => (
                      <div key={c.id} className="commit-item">
                        <span className="commit-msg">{c.message}</span>
                        <div className="commit-meta">
                          <a href={c.url} target="_blank" rel="noreferrer" className="commit-repo">
                            {c.repo}
                          </a>
                          <span className="commit-date num">{c.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="git-empty">
                    <p>No recent public push events in the last 90 days.</p>
                    <a
                      href="https://github.com/caya8205-2"
                      target="_blank"
                      rel="noreferrer"
                      className="git-profile-link"
                    >
                      View repositories on GitHub
                    </a>
                  </div>
                )}
              </div>

              <div className="git-group">
                <h3 className="group-title">Recent stars</h3>

                {loading ? (
                  <div className="loading-skeleton" role="status">Fetching starred repositories…</div>
                ) : stars.length > 0 ? (
                  <div className="ruled star-list">
                    {stars.map((s) => (
                      <div key={s.id} className="star-item">
                        <a href={s.url} target="_blank" rel="noreferrer" className="star-name">
                          {s.name}
                        </a>
                        <p className="star-desc">{s.desc}</p>
                        {s.language && <span className="commit-date">{s.language}</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="git-empty">
                    <p>No starred repositories returned right now.</p>
                    <a
                      href="https://github.com/caya8205-2?tab=stars"
                      target="_blank"
                      rel="noreferrer"
                      className="git-profile-link"
                    >
                      View stars on GitHub
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
