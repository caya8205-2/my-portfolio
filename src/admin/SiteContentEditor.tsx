import { useState } from "react";
import { saveSiteSettings } from "../lib/supabase";
import { SiteSettings, SkillItem } from "../types/cms";

type SectionTab = "hero" | "about" | "skills" | "approach" | "contact";

export default function SiteContentEditor({
  settings,
  localMode,
  onChangeSettings,
}: {
  settings: SiteSettings;
  localMode: boolean;
  onChangeSettings: (next: SiteSettings) => void;
}) {
  const [sectionTab, setSectionTab] = useState<SectionTab>("hero");
  const [draft, setDraft] = useState<SiteSettings>(() => structuredClone(settings));
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [dragArmedIdx, setDragArmedIdx] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const moveContactLink = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return;
    setDraft((prev) => {
      const list = [...prev.contact.links];
      if (from >= list.length || to >= list.length) return prev;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      return {
        ...prev,
        contact: { ...prev.contact, links: list },
      };
    });
  };

  const persist = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      if (!localMode) {
        await saveSiteSettings(draft);
      }
      onChangeSettings(draft);
      setStatusMessage({
        kind: "ok",
        text: localMode
          ? "Updated site content in local preview."
          : "Saved site content to Supabase.",
      });
    } catch (err) {
      setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to save site content." });
    } finally {
      setSaving(false);
    }
  };

  const updateSkillItem = (catIdx: number, itemIdx: number, patch: Partial<SkillItem>) => {
    const nextSections = draft.skills.sections.map((sec, idx) =>
      idx !== catIdx
        ? sec
        : {
            ...sec,
            items: sec.items.map((it, j) => (j !== itemIdx ? it : { ...it, ...patch })),
          }
    );
    setDraft({
      ...draft,
      skills: { ...draft.skills, sections: nextSections },
    });
  };

  return (
    <section className="cms-panel" aria-label="Manage site sections">
      <div className="cms-panel-head">
        <div>
          <h2>Site Content</h2>
          <p className="cms-muted-copy">
            Edit Hero copy, About biography, Skills & tool badges, Engineering Approach, and Contact links.
          </p>
        </div>
      </div>

      <div className="cms-filter-bar" role="tablist" aria-label="Portfolio sections">
        {(
          [
            ["hero", "Hero"],
            ["about", "About"],
            ["skills", "Skills & Stack"],
            ["approach", "Approach"],
            ["contact", "Contact"],
          ] as [SectionTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={sectionTab === key}
            className={`filter-chip ${sectionTab === key ? "tag tag--on" : "tag tag--out"}`}
            onClick={() => setSectionTab(key)}
          >
            <span>{label}</span>
          </button>
        ))}
      </div>

      {statusMessage && (
        <div
          className={`cms-banner ${statusMessage.kind === "err" ? "cms-banner--err" : "cms-banner--ok"}`}
          role={statusMessage.kind === "err" ? "alert" : "status"}
        >
          {statusMessage.text}
        </div>
      )}

      <form onSubmit={persist} className="cms-form-card">
        {sectionTab === "hero" && (
          <div className="cms-stack-fields">
            <div className="cms-grid-2">
              <div className="cms-field">
                <label htmlFor="hero-name" className="cms-label">Display name (H1)</label>
                <input
                  id="hero-name"
                  type="text"
                  value={draft.hero.name}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, name: e.target.value } })}
                  className="cms-input"
                />
              </div>
              <div className="cms-field">
                <label htmlFor="hero-loc" className="cms-label">Location</label>
                <input
                  id="hero-loc"
                  type="text"
                  value={draft.hero.location}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, location: e.target.value } })}
                  className="cms-input"
                />
              </div>
            </div>

            <div className="cms-field">
              <label htmlFor="hero-lead" className="cms-label">Headline sentence</label>
              <textarea
                id="hero-lead"
                rows={2}
                value={draft.hero.lead}
                onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, lead: e.target.value } })}
                className="cms-textarea"
              />
            </div>

            <div className="cms-grid-2">
              <div className="cms-field">
                <label htmlFor="hero-avail" className="cms-label">Availability badge</label>
                <input
                  id="hero-avail"
                  type="text"
                  value={draft.hero.availability}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, availability: e.target.value } })}
                  className="cms-input"
                />
              </div>
              <div className="cms-field">
                <label htmlFor="hero-cta-lbl" className="cms-label">Primary CTA label</label>
                <input
                  id="hero-cta-lbl"
                  type="text"
                  value={draft.hero.ctaLabel}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, ctaLabel: e.target.value } })}
                  className="cms-input"
                />
              </div>
              <div className="cms-field">
                <label htmlFor="hero-cv-lbl" className="cms-label">CV button label</label>
                <input
                  id="hero-cv-lbl"
                  type="text"
                  value={draft.hero.cvLabel}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, cvLabel: e.target.value } })}
                  className="cms-input"
                />
              </div>
              <div className="cms-field">
                <label htmlFor="hero-cv-url" className="cms-label">CV PDF path or URL</label>
                <input
                  id="hero-cv-url"
                  type="text"
                  value={draft.hero.cvUrl}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, cvUrl: e.target.value } })}
                  className="cms-input"
                />
              </div>
            </div>
          </div>
        )}

        {sectionTab === "about" && (
          <div className="cms-stack-fields">
            <div className="cms-grid-2">
              <div className="cms-field">
                <label htmlFor="about-heading" className="cms-label">Heading</label>
                <input
                  id="about-heading"
                  type="text"
                  value={draft.about.heading}
                  onChange={(e) => setDraft({ ...draft, about: { ...draft.about, heading: e.target.value } })}
                  className="cms-input"
                />
              </div>
              <div className="cms-field">
                <label htmlFor="about-range" className="cms-label">Documented work range</label>
                <input
                  id="about-range"
                  type="text"
                  value={draft.about.documentedRange}
                  onChange={(e) =>
                    setDraft({ ...draft, about: { ...draft.about, documentedRange: e.target.value } })
                  }
                  className="cms-input num"
                />
              </div>
            </div>

            {draft.about.paragraphs.map((p, idx) => (
              <div key={idx} className="cms-field">
                <div className="cms-nested-head">
                  <label htmlFor={`about-p-${idx}`} className="cms-label">
                    Bio paragraph {idx + 1}
                  </label>
                  {draft.about.paragraphs.length > 1 && (
                    <button
                      type="button"
                      className="btn btn--quiet cms-sm-btn"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          about: {
                            ...draft.about,
                            paragraphs: draft.about.paragraphs.filter((_, i) => i !== idx),
                          },
                        })
                      }
                    >
                      Remove
                    </button>
                  )}
                </div>
                <textarea
                  id={`about-p-${idx}`}
                  rows={3}
                  value={p}
                  onChange={(e) => {
                    const next = [...draft.about.paragraphs];
                    next[idx] = e.target.value;
                    setDraft({ ...draft, about: { ...draft.about, paragraphs: next } });
                  }}
                  className="cms-textarea"
                />
              </div>
            ))}

            <button
              type="button"
              className="btn btn--quiet cms-sm-btn"
              onClick={() =>
                setDraft({
                  ...draft,
                  about: { ...draft.about, paragraphs: [...draft.about.paragraphs, ""] },
                })
              }
            >
              Add bio paragraph
            </button>
          </div>
        )}

        {sectionTab === "skills" && (
          <div className="cms-stack-fields">
            <div className="cms-grid-2">
              <div className="cms-field">
                <label htmlFor="skills-heading" className="cms-label">Section heading</label>
                <input
                  id="skills-heading"
                  type="text"
                  value={draft.skills.heading}
                  onChange={(e) => setDraft({ ...draft, skills: { ...draft.skills, heading: e.target.value } })}
                  className="cms-input"
                />
              </div>
              <div className="cms-field">
                <label htmlFor="skills-lead" className="cms-label">Lead sentence</label>
                <input
                  id="skills-lead"
                  type="text"
                  value={draft.skills.lead}
                  onChange={(e) => setDraft({ ...draft, skills: { ...draft.skills, lead: e.target.value } })}
                  className="cms-input"
                />
              </div>
            </div>

            {draft.skills.sections.map((sec, catIdx) => (
              <div key={`${sec.category}-${catIdx}`} className="cms-subitem">
                <div className="cms-nested-head">
                  <input
                    type="text"
                    value={sec.category}
                    aria-label="Category name"
                    onChange={(e) => {
                      const next = [...draft.skills.sections];
                      next[catIdx] = { ...next[catIdx], category: e.target.value };
                      setDraft({ ...draft, skills: { ...draft.skills, sections: next } });
                    }}
                    className="cms-input cms-input--compact"
                  />
                  <div className="cms-row-actions">
                    <button
                      type="button"
                      className="btn btn--quiet cms-sm-btn"
                      onClick={() => {
                        const next = [...draft.skills.sections];
                        next[catIdx] = {
                          ...next[catIdx],
                          items: [
                            ...next[catIdx].items,
                            { name: "New tool", monogram: "NT", slug: "" },
                          ],
                        };
                        setDraft({ ...draft, skills: { ...draft.skills, sections: next } });
                      }}
                    >
                      Add tool
                    </button>
                    <button
                      type="button"
                      className="btn btn--quiet cms-sm-btn"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          skills: {
                            ...draft.skills,
                            sections: draft.skills.sections.filter((_, i) => i !== catIdx),
                          },
                        })
                      }
                    >
                      Remove category
                    </button>
                  </div>
                </div>

                <div className="cms-skills-edit-list">
                  {sec.items.map((item, itemIdx) => (
                    <div key={itemIdx} className="cms-skill-edit-row">
                      <input
                        type="text"
                        value={item.name}
                        placeholder="Name"
                        onChange={(e) => updateSkillItem(catIdx, itemIdx, { name: e.target.value })}
                        className="cms-input"
                      />
                      <input
                        type="text"
                        value={item.localSrc || item.src || item.slug || ""}
                        placeholder="SimpleIcons slug or /logos/... or https://..."
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          if (v.startsWith("/")) {
                            updateSkillItem(catIdx, itemIdx, { localSrc: v, src: undefined, slug: undefined });
                          } else if (v.startsWith("http://") || v.startsWith("https://")) {
                            updateSkillItem(catIdx, itemIdx, { src: v, localSrc: undefined, slug: undefined });
                          } else {
                            updateSkillItem(catIdx, itemIdx, { slug: v, src: undefined, localSrc: undefined });
                          }
                        }}
                        className="cms-input num"
                      />
                      <input
                        type="text"
                        value={item.monogram}
                        placeholder="AB"
                        onChange={(e) => updateSkillItem(catIdx, itemIdx, { monogram: e.target.value })}
                        className="cms-input num cms-input--mono-sm"
                      />
                      <button
                        type="button"
                        className="btn btn--quiet cms-sm-btn"
                        onClick={() => {
                          const next = [...draft.skills.sections];
                          next[catIdx] = {
                            ...next[catIdx],
                            items: next[catIdx].items.filter((_, j) => j !== itemIdx),
                          };
                          setDraft({ ...draft, skills: { ...draft.skills, sections: next } });
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <button
              type="button"
              className="btn btn--quiet cms-sm-btn"
              onClick={() =>
                setDraft({
                  ...draft,
                  skills: {
                    ...draft.skills,
                    sections: [...draft.skills.sections, { category: "New Category", items: [] }],
                  },
                })
              }
            >
              Add skill category
            </button>
          </div>
        )}

        {sectionTab === "approach" && (
          <div className="cms-stack-fields">
            <div className="cms-field">
              <label htmlFor="app-head" className="cms-label">Heading</label>
              <input
                id="app-head"
                type="text"
                value={draft.approach.heading}
                onChange={(e) =>
                  setDraft({ ...draft, approach: { ...draft.approach, heading: e.target.value } })
                }
                className="cms-input"
              />
            </div>
            <div className="cms-field">
              <label htmlFor="app-lead" className="cms-label">Lead sentence</label>
              <textarea
                id="app-lead"
                rows={2}
                value={draft.approach.lead}
                onChange={(e) =>
                  setDraft({ ...draft, approach: { ...draft.approach, lead: e.target.value } })
                }
                className="cms-textarea"
              />
            </div>

            {draft.approach.habits.map((h, idx) => (
              <div key={idx} className="cms-subitem">
                <div className="cms-grid-2">
                  <div className="cms-field">
                    <label className="cms-label">Number</label>
                    <input
                      type="text"
                      value={h.num}
                      onChange={(e) => {
                        const next = [...draft.approach.habits];
                        next[idx] = { ...next[idx], num: e.target.value };
                        setDraft({ ...draft, approach: { ...draft.approach, habits: next } });
                      }}
                      className="cms-input num"
                    />
                  </div>
                  <div className="cms-field">
                    <label className="cms-label">Habit title</label>
                    <input
                      type="text"
                      value={h.title}
                      onChange={(e) => {
                        const next = [...draft.approach.habits];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setDraft({ ...draft, approach: { ...draft.approach, habits: next } });
                      }}
                      className="cms-input"
                    />
                  </div>
                </div>
                <div className="cms-field">
                  <label className="cms-label">Description</label>
                  <textarea
                    rows={2}
                    value={h.description}
                    onChange={(e) => {
                      const next = [...draft.approach.habits];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setDraft({ ...draft, approach: { ...draft.approach, habits: next } });
                    }}
                    className="cms-textarea"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {sectionTab === "contact" && (
          <div className="cms-stack-fields">
            <div className="cms-grid-2">
              <div className="cms-field">
                <label htmlFor="cnt-head" className="cms-label">Heading</label>
                <input
                  id="cnt-head"
                  type="text"
                  value={draft.contact.heading}
                  onChange={(e) =>
                    setDraft({ ...draft, contact: { ...draft.contact, heading: e.target.value } })
                  }
                  className="cms-input"
                />
              </div>
              <div className="cms-field">
                <label htmlFor="cnt-loc" className="cms-label">Location</label>
                <input
                  id="cnt-loc"
                  type="text"
                  value={draft.contact.location}
                  onChange={(e) =>
                    setDraft({ ...draft, contact: { ...draft.contact, location: e.target.value } })
                  }
                  className="cms-input"
                />
              </div>
            </div>

            <div className="cms-field">
              <label htmlFor="cnt-sub" className="cms-label">Subtitle</label>
              <textarea
                id="cnt-sub"
                rows={2}
                value={draft.contact.sub}
                onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, sub: e.target.value } })}
                className="cms-textarea"
              />
            </div>

            {draft.contact.links.map((link, idx) => {
              const isDragging = dragIdx === idx;
              const isDragOver = dragOverIdx === idx && dragIdx !== null && dragIdx !== idx;
              return (
              <div
                key={idx}
                className={`cms-subitem cms-subitem--draggable${isDragging ? " is-dragging" : ""}${isDragOver ? " is-drag-over" : ""}`}
                draggable={dragArmedIdx === idx}
                onDragStart={(e) => {
                  setDragIdx(idx);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(idx));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverIdx !== idx) setDragOverIdx(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const sourceIdx = dragIdx ?? Number.parseInt(e.dataTransfer.getData("text/plain"), 10);
                  if (!Number.isNaN(sourceIdx)) {
                    moveContactLink(sourceIdx, idx);
                  }
                  setDragIdx(null);
                  setDragOverIdx(null);
                  setDragArmedIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setDragOverIdx(null);
                  setDragArmedIdx(null);
                }}
              >
                <div className="cms-nested-head">
                  <span
                    className="cms-drag-handle num"
                    title="Drag to reorder"
                    onMouseEnter={() => setDragArmedIdx(idx)}
                    onMouseLeave={() => {
                      if (dragIdx === null) setDragArmedIdx(null);
                    }}
                    onPointerDown={() => setDragArmedIdx(idx)}
                    onPointerUp={() => setDragArmedIdx(null)}
                  >
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                      <circle cx="5" cy="3.5" r="1.3" />
                      <circle cx="11" cy="3.5" r="1.3" />
                      <circle cx="5" cy="8" r="1.3" />
                      <circle cx="11" cy="8" r="1.3" />
                      <circle cx="5" cy="12.5" r="1.3" />
                      <circle cx="11" cy="12.5" r="1.3" />
                    </svg>
                    <span>Link {String(idx + 1).padStart(2, "0")}</span>
                  </span>
                  <div className="cms-row-actions">
                    <button
                      type="button"
                      className="cms-icon-btn"
                      disabled={idx === 0}
                      aria-label={`Move ${link.label || `link ${idx + 1}`} up`}
                      onClick={() => moveContactLink(idx, idx - 1)}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      className="cms-icon-btn"
                      disabled={idx === draft.contact.links.length - 1}
                      aria-label={`Move ${link.label || `link ${idx + 1}`} down`}
                      onClick={() => moveContactLink(idx, idx + 1)}
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      className="btn btn--quiet cms-sm-btn"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          contact: {
                            ...draft.contact,
                            links: draft.contact.links.filter((_, i) => i !== idx),
                          },
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="cms-grid-2">
                  <div className="cms-field">
                    <label className="cms-label">Channel label</label>
                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) => {
                        const next = [...draft.contact.links];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setDraft({ ...draft, contact: { ...draft.contact, links: next } });
                      }}
                      className="cms-input"
                    />
                  </div>
                  <div className="cms-field">
                    <label className="cms-label">Handle / display text</label>
                    <input
                      type="text"
                      value={link.handle}
                      onChange={(e) => {
                        const next = [...draft.contact.links];
                        next[idx] = { ...next[idx], handle: e.target.value };
                        setDraft({ ...draft, contact: { ...draft.contact, links: next } });
                      }}
                      className="cms-input"
                    />
                  </div>
                </div>
                <div className="cms-field">
                  <label className="cms-label">Link URL</label>
                  <input
                    type="text"
                    value={link.href}
                    onChange={(e) => {
                      const next = [...draft.contact.links];
                      next[idx] = { ...next[idx], href: e.target.value };
                      setDraft({ ...draft, contact: { ...draft.contact, links: next } });
                    }}
                    className="cms-input"
                  />
                </div>
              </div>
              );
            })}

            <button
              type="button"
              className="btn btn--quiet cms-sm-btn"
              onClick={() =>
                setDraft({
                  ...draft,
                  contact: {
                    ...draft.contact,
                    links: [...draft.contact.links, { label: "", handle: "", href: "" }],
                  },
                })
              }
            >
              Add contact link
            </button>
          </div>
        )}

        <div className="cms-form-actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? "Saving..." : "Save site content"}
          </button>
        </div>
      </form>
    </section>
  );
}
