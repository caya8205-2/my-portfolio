import { usePortfolioData } from "../context/PortfolioDataContext";
import { useReveal } from "../hooks/useReveal";
import "./Contact.css";

export default function Contact() {
  const { data } = usePortfolioData();
  const { contact } = data.settings;
  const revealRef = useReveal<HTMLDivElement>();

  return (
    <section className="contact section-pad-l" id="contact">
      <div className="container">
        <div ref={revealRef} data-reveal="" className="contact-layout">
          <div className="contact-intro">
            <h2 className="contact-heading">{contact.heading}</h2>
            <p className="lead contact-sub">{contact.sub}</p>
            <div className="contact-meta">
              <span className="tag tag--in" role="status">{contact.availability}</span>
              <span className="contact-city">{contact.location}</span>
            </div>
          </div>

          <div className="ruled contact-links">
            {contact.links.map((l, idx) => (
              <a key={`${l.label}-${l.href}-${idx}`} href={l.href} className="contact-link" target="_blank" rel="noreferrer">
                <span className="link-label">{l.label}</span>
                <span className="link-handle">{l.handle}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
