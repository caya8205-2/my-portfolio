import { useEffect, useState } from "react";
import "./Navbar.css";

const sectionLinks = ["projects", "skills", "about", "approach", "contact"];

const labels: Record<string, string> = {
  projects: "Projects",
  skills: "Skills",
  about: "About",
  approach: "Approach",
  contact: "Contact",
};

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

export default function Navbar({
  currentPath = "/",
  onNavigate,
}: {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}) {
  const isHome = currentPath === "/" || currentPath === "";
  const isBlog = currentPath === "/blog" || currentPath.startsWith("/blog/");
  const sectionHref = (section: string) => (isHome ? `#${section}` : `/#${section}`);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.mode = theme;
    document.documentElement.classList.remove("light-mode");
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => {
    document.documentElement.classList.add("theme-switching");
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove("theme-switching");
      });
    });
  };

  const handleLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    setMenuOpen(false);
    if (!onNavigate) return;
    if (target.startsWith("#") && isHome) return;
    event.preventDefault();
    onNavigate(target);
  };

  return (
    <header className="nav-shell">
      <div className="container">
        <nav className="navbar" aria-label="Primary navigation">
          <a
            href={isHome ? "#hero" : "/"}
            className="nav-logo"
            aria-label="Heryana Romansyah P. home"
            onClick={(event) => handleLinkClick(event, isHome ? "#hero" : "/")}
          >
            HR.
          </a>

          <ul id="primary-nav-list" className={`nav-links ${menuOpen ? "is-open" : ""}`}>
            {sectionLinks.map((l) => {
              const target = sectionHref(l);
              return (
                <li key={l}>
                  <a href={target} onClick={(event) => handleLinkClick(event, target)}>
                    {labels[l] ?? l}
                  </a>
                </li>
              );
            })}
            <li>
              <a
                href="/blog"
                className={isBlog ? "is-active" : undefined}
                aria-current={isBlog ? "page" : undefined}
                onClick={(event) => handleLinkClick(event, "/blog")}
              >
                Blog
              </a>
            </li>
          </ul>

          <div className="nav-actions">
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
              href={sectionHref("contact")}
              className="btn btn--quiet nav-cta"
              onClick={(event) => handleLinkClick(event, sectionHref("contact"))}
            >
              Contact
            </a>

            <button
              type="button"
              className="nav-menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="primary-nav-list"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
