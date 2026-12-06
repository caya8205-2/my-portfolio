import { useReveal } from "../hooks/useReveal";
import "./Contact.css";

const links = [
  { label: "GitHub", handle: "@caya8205-2", href: "https://github.com/caya8205-2" },
  { label: "Email", handle: "yannz.2005@gmail.com", href: "mailto:yannz.2005@gmail.com" },
  { label: "Instagram", handle: "@ryannotfound404", href: "https://instagram.com/ryannotfound404" },
  { label: "Whatsapp", handle: "081287110249", href: "https://wa.me/6281287110249" },
];

export default function Contact() {
  const revealRef = useReveal<HTMLDivElement>();

  return (
    <section className="contact section-pad-l" id="contact">
      <div className="container">
        <div ref={revealRef} data-reveal="" className="contact-layout">
          <div className="contact-intro">
            <h2 className="contact-heading">Get in touch</h2>
            <p className="lead contact-sub">
              Available for remote engineering roles, freelance builds, or technical conversations. Email or WhatsApp gets the fastest reply.
            </p>
            <div className="contact-meta">
              <span className="tag tag--in" role="status">Open to remote</span>
              <span className="contact-city">Yogyakarta, ID</span>
            </div>
          </div>

          <div className="ruled contact-links">
            {links.map((l) => (
              <a key={l.label} href={l.href} className="contact-link" target="_blank" rel="noreferrer">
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
