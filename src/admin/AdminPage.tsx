import { Session } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import { usePortfolioData } from "../context/PortfolioDataContext";
import {
  checkIsAdmin,
  fetchAdminPortfolio,
  getSession,
  isSupabaseConfigured,
  seedInitialPortfolioData,
  signInWithPassword,
  signOut,
  supabase,
} from "../lib/supabase";
import BlogEditor from "./BlogEditor";
import CaseStudiesEditor from "./CaseStudiesEditor";
import ProjectsEditor from "./ProjectsEditor";
import SiteContentEditor from "./SiteContentEditor";
import "./AdminPage.css";

type AdminTab = "overview" | "projects" | "case-studies" | "blog" | "site";

function readTabFromUrl(): AdminTab {
  const param = new URLSearchParams(window.location.search).get("tab");
  if (
    param === "overview" ||
    param === "projects" ||
    param === "case-studies" ||
    param === "blog" ||
    param === "site"
  ) {
    return param;
  }
  return "overview";
}

function getInitialTheme(): "light" | "dark" {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

export default function AdminPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { data, setLocalData, refresh } = usePortfolioData();
  const [activeTab, setActiveTab] = useState<AdminTab>(readTabFromUrl);
  const [localPreviewActive, setLocalPreviewActive] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(getInitialTheme);

  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [adminDataLoading, setAdminDataLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [overviewNotice, setOverviewNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const loadedUserIdRef = useRef<string | null>(null);
  const loadingUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.mode = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    const onPopState = () => setActiveTab(readTabFromUrl());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    const syncAuth = async (nextSession: Session | null) => {
      if (!mounted) return;
      setSession(nextSession);
      if (!nextSession) {
        loadedUserIdRef.current = null;
        loadingUserIdRef.current = null;
        setIsAdmin(false);
        setAuthLoading(false);
        return;
      }

      const userId = nextSession.user.id;
      if (loadedUserIdRef.current === userId || loadingUserIdRef.current === userId) {
        setAuthLoading(false);
        return;
      }

      loadingUserIdRef.current = userId;
      try {
        const allowed = await checkIsAdmin(userId);
        if (!mounted) return;
        setIsAdmin(allowed);
        if (allowed) {
          setAdminDataLoading(true);
          try {
            const adminSnapshot = await fetchAdminPortfolio();
            if (mounted) {
              setLocalData(adminSnapshot);
              loadedUserIdRef.current = userId;
            }
          } catch (err) {
            if (mounted) {
              setOverviewNotice({
                kind: "err",
                text: err instanceof Error ? err.message : "Failed to load CMS records.",
              });
            }
          } finally {
            if (mounted) setAdminDataLoading(false);
          }
        }
      } finally {
        if (loadingUserIdRef.current === userId) {
          loadingUserIdRef.current = null;
        }
        if (mounted) setAuthLoading(false);
      }
    };

    void getSession().then(syncAuth);
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void syncAuth(nextSession);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [setLocalData]);

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    const url = tab === "overview" ? "/admin" : `/admin?tab=${tab}`;
    window.history.pushState({}, "", url);
  };

  const toggleTheme = () => {
    document.documentElement.classList.add("theme-switching");
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove("theme-switching");
      });
    });
  };

  const handleSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPassword(email.trim(), password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setOverviewNotice(null);
    try {
      await seedInitialPortfolioData();
      const fresh = await fetchAdminPortfolio();
      setLocalData(fresh);
      await refresh();
      setOverviewNotice({
        kind: "ok",
        text: "Seeded default site settings, 11 projects, and 6 case studies into Supabase.",
      });
    } catch (err) {
      setOverviewNotice({
        kind: "err",
        text: err instanceof Error ? err.message : "Seeding failed.",
      });
    } finally {
      setSeeding(false);
    }
  };

  const canEnterWorkspace = localPreviewActive || (isSupabaseConfigured && Boolean(session) && isAdmin);
  const localMode = !isSupabaseConfigured || localPreviewActive;

  const projectCount = data.projects.length;
  const featuredCount = data.projects.filter((p) => p.featured).length;
  const caseStudyCount = Object.keys(data.caseStudies).length;
  const publishedPostCount = data.posts.filter((p) => p.published).length;
  const draftPostCount = data.posts.filter((p) => !p.published).length;

  return (
    <div className="cms-shell">
      <header className="cms-topbar">
        <div className="container cms-topbar-inner">
          <div className="cms-brand-group">
            <a
              href="/"
              className="nav-logo"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("/");
              }}
            >
              HR.
            </a>
            <span className="tag tag--out">CMS</span>
            {localMode && <span className="tag tag--in">Local preview</span>}
          </div>

          {canEnterWorkspace && (
            <nav className="cms-tabs" aria-label="CMS sections">
              {(
                [
                  ["overview", "Overview"],
                  ["projects", "Projects"],
                  ["case-studies", "Case Studies"],
                  ["blog", "Blog"],
                  ["site", "Site Content"],
                ] as [AdminTab, string][]
              ).map(([tabKey, tabLabel]) => (
                <button
                  key={tabKey}
                  type="button"
                  aria-current={activeTab === tabKey ? "page" : undefined}
                  className={`cms-tab ${activeTab === tabKey ? "is-active" : ""}`}
                  onClick={() => selectTab(tabKey)}
                >
                  {tabLabel}
                </button>
              ))}
            </nav>
          )}

          <div className="cms-top-actions">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
              aria-pressed={theme === "dark"}
            >
              {theme === "light" ? (
                <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              )}
            </button>
            <a
              href="/"
              className="btn btn--quiet cms-sm-btn"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("/");
              }}
            >
              View site
            </a>
            {session && (
              <button
                type="button"
                className="btn btn--quiet cms-sm-btn"
                onClick={() => void signOut()}
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="container cms-main">
        {!canEnterWorkspace ? (
          authLoading ? (
            <div className="well cms-gate-card" aria-busy="true">
              <h1>Checking session…</h1>
              <p className="cms-muted-copy">Verifying Supabase authentication and admin access.</p>
            </div>
          ) : !isSupabaseConfigured ? (
            <section className="well cms-gate-card" aria-label="Supabase setup required">
              <h1>Connect Supabase to persist live edits</h1>
              <p>
                No Supabase credentials are configured in the environment yet. Public pages render the portfolio defaults cleanly, and you can test every CMS editor right now in local preview mode.
              </p>

              <ol className="cms-setup-steps">
                <li>Create a free Supabase project, open SQL Editor, and run <code>supabase/schema.sql</code>.</li>
                <li>Create your admin user in Authentication, then insert that user ID into <code>public.admin_users</code>.</li>
                <li>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> and Vercel Environment Variables.</li>
              </ol>

              <div className="cms-form-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setLocalPreviewActive(true)}
                >
                  Open local preview
                </button>
                <a
                  href="/"
                  className="btn btn--quiet"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate("/");
                  }}
                >
                  Back to portfolio
                </a>
              </div>
            </section>
          ) : !session ? (
            <form onSubmit={handleSignIn} className="well cms-gate-card cms-auth-form">
              <h1>Sign in to Portfolio CMS</h1>
              <p className="cms-muted-copy">
                Sign in with your Supabase admin email and password to manage projects, case studies, blog posts, and page copy.
              </p>

              {authError && (
                <div className="cms-banner cms-banner--err" role="alert">
                  {authError}
                </div>
              )}

              <div className="cms-field">
                <label htmlFor="cms-email" className="cms-label">Email</label>
                <input
                  id="cms-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="cms-input"
                />
              </div>

              <div className="cms-field">
                <label htmlFor="cms-pass" className="cms-label">Password</label>
                <input
                  id="cms-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="cms-input"
                />
              </div>

              <div className="cms-form-actions">
                <button type="submit" className="btn btn--primary" disabled={signingIn}>
                  {signingIn ? "Signing in…" : "Sign in"}
                </button>
              </div>
            </form>
          ) : (
            <div className="well cms-gate-card" role="alert">
              <h1>Admin access required</h1>
              <p>
                Signed in as <code>{session.user.email}</code>, but this account is not listed in <code>public.admin_users</code>.
              </p>
              <button type="button" className="btn btn--quiet" onClick={() => void signOut()}>
                Sign out
              </button>
            </div>
          )
        ) : (
          <div className="cms-workspace">
            {localMode && (
              <div className="cms-banner cms-banner--info" role="status">
                <span>
                  Local preview mode: changes apply live across the app while this tab stays open. Connect Supabase via <code>.env.local</code> and run <code>supabase/schema.sql</code> to save permanently.
                </span>
              </div>
            )}

            {overviewNotice && (
              <div
                className={`cms-banner ${overviewNotice.kind === "err" ? "cms-banner--err" : "cms-banner--ok"}`}
                role={overviewNotice.kind === "err" ? "alert" : "status"}
              >
                {overviewNotice.text}
              </div>
            )}

            {adminDataLoading ? (
              <div className="well cms-panel" aria-busy="true">
                <p>Loading CMS content from Supabase…</p>
              </div>
            ) : activeTab === "overview" ? (
              <section className="cms-panel" aria-label="CMS overview">
                <div className="cms-panel-head">
                  <div>
                    <h1>Portfolio CMS Overview</h1>
                    <p className="cms-muted-copy">
                      Central control for projects, Hero featured tabs, case studies, editorial blog posts, and landing sections.
                    </p>
                  </div>
                </div>

                <div className="cms-stats-grid">
                  <div className="cms-stat-card">
                    <span className="cms-stat-num num">{projectCount}</span>
                    <span className="cms-stat-label">Projects ({featuredCount} featured in Hero)</span>
                  </div>
                  <div className="cms-stat-card">
                    <span className="cms-stat-num num">{caseStudyCount}</span>
                    <span className="cms-stat-label">Case studies</span>
                  </div>
                  <div className="cms-stat-card">
                    <span className="cms-stat-num num">{publishedPostCount}</span>
                    <span className="cms-stat-label">Published blog posts</span>
                  </div>
                  <div className="cms-stat-card">
                    <span className="cms-stat-num num">{draftPostCount}</span>
                    <span className="cms-stat-label">Draft posts</span>
                  </div>
                </div>

                <div className="cms-overview-actions">
                  <button type="button" className="btn btn--primary" onClick={() => selectTab("projects")}>
                    Manage projects
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={() => selectTab("case-studies")}>
                    Manage case studies
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={() => selectTab("blog")}>
                    Write blog post
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={() => selectTab("site")}>
                    Edit site content
                  </button>
                </div>

                {!localMode && (
                  <div className="cms-form-card">
                    <h3>Seed Initial Portfolio Data</h3>
                    <p className="cms-muted-copy">
                      On a brand-new Supabase database, click below to populate your existing Hero, About, Skills, Approach, Contact, 11 projects, and 6 case studies once.
                    </p>
                    <div className="cms-form-actions">
                      <button
                        type="button"
                        className="btn btn--quiet"
                        disabled={seeding}
                        onClick={() => void handleSeed()}
                      >
                        {seeding ? "Seeding database…" : "Seed initial portfolio data"}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            ) : activeTab === "projects" ? (
              <ProjectsEditor
                projects={data.projects}
                caseStudySlugs={Object.keys(data.caseStudies)}
                localMode={localMode}
                onChangeProjects={(next) => setLocalData((prev) => ({ ...prev, projects: next }))}
              />
            ) : activeTab === "case-studies" ? (
              <CaseStudiesEditor
                caseStudies={data.caseStudies}
                localMode={localMode}
                onChangeCaseStudies={(next) => setLocalData((prev) => ({ ...prev, caseStudies: next }))}
              />
            ) : activeTab === "blog" ? (
              <BlogEditor
                posts={data.posts}
                localMode={localMode}
                onChangePosts={(next) => setLocalData((prev) => ({ ...prev, posts: next }))}
              />
            ) : (
              <SiteContentEditor
                settings={data.settings}
                localMode={localMode}
                onChangeSettings={(next) => setLocalData((prev) => ({ ...prev, settings: next }))}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
