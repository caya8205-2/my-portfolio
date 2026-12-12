import { usePortfolioData } from "../context/PortfolioDataContext";
import { useReveal } from "../hooks/useReveal";
import "./About.css";

export default function About() {
  const { data } = usePortfolioData();
  const { about } = data.settings;
  const revealRef = useReveal<HTMLDivElement>();

  const projectCount = data.projects.filter((p) => p.published).length;
  const caseStudyCount = Object.values(data.caseStudies).filter((c) => c.published).length;

  const facts = [
    { num: String(projectCount), label: "Projects on this page" },
    { num: String(caseStudyCount), label: "Full case studies" },
    { num: about.documentedRange, label: "Documented work" },
  ];

  return (
    <section className="about section-pad-l" id="about">
      <div className="container">
        <div ref={revealRef} data-reveal="" className="about-layout">
          <div className="about-copy">
            <h2 className="about-heading">{about.heading}</h2>

            <div className="about-text">
              {about.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="plate about-stats" aria-label="Portfolio summary">
            {facts.map((s) => (
              <div key={s.label} className="stat-item">
                <span className="stat-num num">{s.num}</span>
                <span className="stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
