import "./Footer.css";

const links = ["projects", "skills", "about", "approach", "contact"];
const labels: Record<string, string> = {
  projects: "Projects",
  skills: "Skills",
  about: "About",
  approach: "Approach",
  contact: "Contact",
};
const social = [
  { label: "GitHub", href: "https://github.com/caya8205-2" },
  { label: "Email", href: "mailto:yannz.2005@gmail.com" },
];

export default function Footer({
  currentPath = "/",
  onNavigate,
}: {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}) {
  const isHome = currentPath === "/" || currentPath === "";
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const handleNav = (event: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    if (onNavigate) {
      if (target.startsWith("#") && isHome) return;
      event.preventDefault();
      onNavigate(target);
      return;
    }
    if (!isHome) {
      event.preventDefault();
      window.location.assign(target);
    }
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <p className="footer-desc">Heryana Romansyah P., software engineer in Yogyakarta.</p>
          <div className="footer-col">
            <h3>Navigation</h3>
            <ul>
              {links.map((l) => {
                const target = isHome ? `#${l}` : `/#${l}`;
                return (
                  <li key={l}>
                    <a href={target} onClick={(event) => handleNav(event, target)}>
                      {labels[l] ?? l}
                    </a>
                  </li>
                );
              })}
              <li>
                <a href="/blog" onClick={(event) => handleNav(event, "/blog")}>
                  Blog
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Connect</h3>
            <ul>
              {social.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 Caya8205.</p>
          <button type="button" onClick={scrollToTop} className="footer-to-top">
            Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}
