import { usePortfolioData } from "../context/PortfolioDataContext";
import { useReveal } from "../hooks/useReveal";
import "./Approach.css";

export default function Approach() {
  const { data } = usePortfolioData();
  const { approach } = data.settings;
  const revealRef = useReveal<HTMLDivElement>();

  return (
    <section className="approach section-pad-m" id="approach">
      <div className="container">
        <div ref={revealRef} data-reveal="" className="approach-layout">
          <div className="approach-intro">
            <h2 className="approach-heading">{approach.heading}</h2>
            <p className="lead approach-copy">{approach.lead}</p>
          </div>

          <ol className="ruled approach-list">
            {approach.habits.map((item) => (
              <li key={item.num} className="approach-row">
                <span className="approach-num num">{item.num}</span>
                <div className="approach-row-body">
                  <h3 className="approach-row-title">{item.title}</h3>
                  <p className="approach-row-desc">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
