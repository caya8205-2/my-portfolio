import { useReveal } from "../hooks/useReveal";
import "./About.css";

const facts = [
  { num: "12", label: "Projects on this page" },
  { num: "6", label: "Full case studies" },
  { num: "2024 to 2026", label: "Documented work" },
];

export default function About() {
  const revealRef = useReveal<HTMLDivElement>();

  return (
    <section className="about section-pad-l" id="about">
      <div className="container">
        <div ref={revealRef} data-reveal="" className="about-layout">
          <div className="about-copy">
            <h2 className="about-heading">Ryan, based in Yogyakarta.</h2>

            <div className="about-text">
              <p>
                I work as a Software Engineer in R&amp;D at Banyumedia Digital. Most of my time goes into TypeScript backends, React and Svelte interfaces, Laravel business software, and Rust utilities.
              </p>
              <p>
                Outside of work, I run local AI models, play games, and spend extra time fixing the small interface bugs that usually get ignored.
              </p>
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
