import { useReveal } from "../hooks/useReveal";
import "./Approach.css";

const habits = [
  {
    num: "01",
    title: "Clear milestones",
    description:
      "I break each build into working slices so the interface, API, and database changes ship together instead of waiting for a late integration pass.",
  },
  {
    num: "02",
    title: "Readable handoff",
    description:
      "I keep file structure explicit, names plain, and state transitions predictable so anyone picking up the repository can change things without guessing.",
  },
  {
    num: "03",
    title: "Quiet interfaces",
    description:
      "I lean on typography, clear contrast, and restrained motion so the content and controls carry the screen without decorative noise.",
  },
];

export default function Approach() {
  const revealRef = useReveal<HTMLDivElement>();

  return (
    <section className="approach section-pad-m" id="approach">
      <div className="container">
        <div ref={revealRef} data-reveal="" className="approach-layout">
          <div className="approach-intro">
            <h2 className="approach-heading">How I work</h2>
            <p className="lead approach-copy">
              I start with the smallest version that runs, test it against real usage, and tighten the rough edges before adding features.
            </p>
          </div>

          <ol className="ruled approach-list">
            {habits.map((item) => (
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
