import { useState } from "react";
import { slugify } from "../lib/markdown";
import {
  deleteCaseStudy as deleteRemoteCaseStudy,
  upsertCaseStudy as upsertRemoteCaseStudy,
} from "../lib/supabase";
import { CaseStudyRecord, CaseStudyShowcase } from "../types/cms";
import MediaUploadField from "./MediaUploadField";

function createBlankCaseStudy(): CaseStudyRecord {
  return {
    slug: "",
    name: "",
    eyebrow: "",
    year: String(new Date().getFullYear()),
    summary: "",
    role: "",
    stack: [],
    challenge: "",
    approach: "",
    outcome: "",
    images: [],
    showcases: [],
    links: [],
    published: true,
  };
}

export default function CaseStudiesEditor({
  caseStudies,
  localMode,
  onChangeCaseStudies,
}: {
  caseStudies: Record<string, CaseStudyRecord>;
  localMode: boolean;
  onChangeCaseStudies: (next: Record<string, CaseStudyRecord>) => void;
}) {
  const entries = Object.values(caseStudies);
  const [editing, setEditing] = useState<CaseStudyRecord | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [stackText, setStackText] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const openEditor = (cs: CaseStudyRecord, creating: boolean) => {
    setIsNew(creating);
    setEditing({
      ...cs,
      images: cs.images.map((i) => ({ ...i })),
      showcases: (cs.showcases ?? []).map((s) => ({
        ...s,
        images: s.images.map((img) => ({ ...img })),
      })),
      links: (cs.links ?? []).map((l) => ({ ...l })),
    });
    setStackText(cs.stack.join(", "));
    setStatusMessage(null);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const cleanName = editing.name.trim();
    const cleanSlug = (editing.slug.trim() || slugify(cleanName)).trim();
    if (!cleanName || !cleanSlug) {
      setStatusMessage({ kind: "err", text: "Name and slug are required." });
      return;
    }

    const record: CaseStudyRecord = {
      ...editing,
      slug: cleanSlug,
      name: cleanName,
      eyebrow: editing.eyebrow.trim(),
      year: editing.year.trim() || "2026",
      summary: editing.summary.trim(),
      role: editing.role.trim(),
      stack: stackText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      challenge: editing.challenge.trim(),
      approach: editing.approach.trim(),
      outcome: editing.outcome.trim(),
      images: editing.images.filter((i) => i.src.trim()),
      showcases:
        editing.showcases && editing.showcases.length > 0
          ? editing.showcases
              .filter((s) => s.title.trim())
              .map((s) => ({
                ...s,
                images: s.images.filter((img) => img.src.trim()),
              }))
          : undefined,
      links:
        editing.links && editing.links.length > 0
          ? editing.links.filter((l) => l.label.trim() && l.href.trim())
          : undefined,
    };

    setSaving(true);
    setStatusMessage(null);
    try {
      const saved = localMode ? record : await upsertRemoteCaseStudy(record);
      onChangeCaseStudies({
        ...caseStudies,
        [saved.slug]: saved,
      });
      setEditing(null);
      setStatusMessage({
        kind: "ok",
        text: localMode
          ? `Saved case study "${saved.name}" in local preview.`
          : `Saved case study "${saved.name}" to Supabase.`,
      });
    } catch (err) {
      setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to save case study." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slug: string) => {
    setStatusMessage(null);
    try {
      if (!localMode) {
        await deleteRemoteCaseStudy(slug);
      }
      const next = { ...caseStudies };
      delete next[slug];
      onChangeCaseStudies(next);
      setConfirmDeleteSlug(null);
      setStatusMessage({ kind: "ok", text: `Deleted case study "${slug}".` });
    } catch (err) {
      setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to delete case study." });
    }
  };

  const updateShowcase = (idx: number, patch: Partial<CaseStudyShowcase>) => {
    if (!editing) return;
    const list = [...(editing.showcases ?? [])];
    list[idx] = { ...list[idx], ...patch };
    setEditing({ ...editing, showcases: list });
  };

  return (
    <section className="cms-panel" aria-label="Manage case studies">
      <div className="cms-panel-head">
        <div>
          <h2>Case Studies (/projects/:slug)</h2>
          <p className="cms-muted-copy">
            Edit deep-dive narratives, technology stack badges, gallery screenshots, multi-screen showcases, and action links.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--primary cms-sm-btn"
          onClick={() => openEditor(createBlankCaseStudy(), true)}
        >
          New case study
        </button>
      </div>

      {statusMessage && (
        <div
          className={`cms-banner ${statusMessage.kind === "err" ? "cms-banner--err" : "cms-banner--ok"}`}
          role={statusMessage.kind === "err" ? "alert" : "status"}
        >
          {statusMessage.text}
        </div>
      )}

      {editing && (
        <form onSubmit={handleSave} className="cms-form-card">
          <div className="cms-form-head">
            <h3>{isNew ? "Create case study" : `Edit ${editing.name}`}</h3>
            <button type="button" className="btn btn--quiet cms-sm-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>

          <div className="cms-grid-2">
            <div className="cms-field">
              <label htmlFor="cs-name" className="cms-label">Title</label>
              <input
                id="cs-name"
                type="text"
                required
                value={editing.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setEditing((prev) =>
                    prev ? { ...prev, name, slug: isNew ? slugify(name) : prev.slug } : null
                  );
                }}
                className="cms-input"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="cs-slug" className="cms-label">URL slug (/projects/...)</label>
              <input
                id="cs-slug"
                type="text"
                required
                value={editing.slug}
                disabled={!isNew}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                className="cms-input num"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="cs-scope" className="cms-label">Scope</label>
              <input
                id="cs-scope"
                type="text"
                value={editing.eyebrow}
                onChange={(e) => setEditing({ ...editing, eyebrow: e.target.value })}
                placeholder="Desktop music system, 2026"
                className="cms-input"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="cs-role" className="cms-label">Role / Contribution</label>
              <input
                id="cs-role"
                type="text"
                value={editing.role}
                onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                className="cms-input"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="cs-year" className="cms-label">Year</label>
              <input
                id="cs-year"
                type="text"
                value={editing.year}
                onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                className="cms-input num"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="cs-stack" className="cms-label">Stack (comma-separated)</label>
              <input
                id="cs-stack"
                type="text"
                value={stackText}
                onChange={(e) => setStackText(e.target.value)}
                className="cms-input"
              />
            </div>
          </div>

          <div className="cms-field">
            <label htmlFor="cs-summary" className="cms-label">Summary</label>
            <textarea
              id="cs-summary"
              rows={2}
              value={editing.summary}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              className="cms-textarea"
            />
          </div>

          <div className="cms-field">
            <label htmlFor="cs-challenge" className="cms-label">The problem</label>
            <textarea
              id="cs-challenge"
              rows={3}
              value={editing.challenge}
              onChange={(e) => setEditing({ ...editing, challenge: e.target.value })}
              className="cms-textarea"
            />
          </div>

          <div className="cms-field">
            <label htmlFor="cs-approach" className="cms-label">The system</label>
            <textarea
              id="cs-approach"
              rows={3}
              value={editing.approach}
              onChange={(e) => setEditing({ ...editing, approach: e.target.value })}
              className="cms-textarea"
            />
          </div>

          <div className="cms-field">
            <label htmlFor="cs-outcome" className="cms-label">The result</label>
            <textarea
              id="cs-outcome"
              rows={2}
              value={editing.outcome}
              onChange={(e) => setEditing({ ...editing, outcome: e.target.value })}
              className="cms-textarea"
            />
          </div>

          <div className="cms-subblock">
            <div className="cms-subblock-head">
              <h4>Standard Gallery Images ({editing.images.length})</h4>
              <button
                type="button"
                className="btn btn--quiet cms-sm-btn"
                onClick={() =>
                  setEditing({
                    ...editing,
                    images: [...editing.images, { src: "", alt: "", caption: "" }],
                  })
                }
              >
                Add screenshot
              </button>
            </div>
            {editing.images.map((img, idx) => (
              <div key={idx} className="cms-subitem">
                <div className="cms-nested-head">
                  <span className="num">Image {String(idx + 1).padStart(2, "0")}</span>
                  <button
                    type="button"
                    className="btn btn--quiet cms-sm-btn"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        images: editing.images.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
                <MediaUploadField
                  label="Screenshot file or URL"
                  value={img.src}
                  onChange={(url) => {
                    const next = [...editing.images];
                    next[idx] = { ...next[idx], src: url };
                    setEditing({ ...editing, images: next });
                  }}
                  folder={`case-studies/${editing.slug || "draft"}`}
                  localMode={localMode}
                />
                <div className="cms-grid-2">
                  <div className="cms-field">
                    <label className="cms-label">Alt text</label>
                    <input
                      type="text"
                      value={img.alt}
                      onChange={(e) => {
                        const next = [...editing.images];
                        next[idx] = { ...next[idx], alt: e.target.value };
                        setEditing({ ...editing, images: next });
                      }}
                      className="cms-input"
                    />
                  </div>
                  <div className="cms-field">
                    <label className="cms-label">Caption</label>
                    <input
                      type="text"
                      value={img.caption}
                      onChange={(e) => {
                        const next = [...editing.images];
                        next[idx] = { ...next[idx], caption: e.target.value };
                        setEditing({ ...editing, images: next });
                      }}
                      className="cms-input"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="cms-subblock">
            <div className="cms-subblock-head">
              <h4>Multi-Screen Showcases ({editing.showcases?.length ?? 0})</h4>
              <button
                type="button"
                className="btn btn--quiet cms-sm-btn"
                onClick={() =>
                  setEditing({
                    ...editing,
                    showcases: [
                      ...(editing.showcases ?? []),
                      { title: "", description: "", images: [{ src: "", alt: "" }] },
                    ],
                  })
                }
              >
                Add showcase group
              </button>
            </div>
            {(editing.showcases ?? []).map((sc, sIdx) => (
              <div key={sIdx} className="cms-subitem">
                <div className="cms-nested-head">
                  <span className="num">Showcase {String(sIdx + 1).padStart(2, "0")}</span>
                  <button
                    type="button"
                    className="btn btn--quiet cms-sm-btn"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        showcases: (editing.showcases ?? []).filter((_, i) => i !== sIdx),
                      })
                    }
                  >
                    Remove group
                  </button>
                </div>
                <div className="cms-grid-2">
                  <div className="cms-field">
                    <label className="cms-label">Showcase title</label>
                    <input
                      type="text"
                      value={sc.title}
                      onChange={(e) => updateShowcase(sIdx, { title: e.target.value })}
                      className="cms-input"
                    />
                  </div>
                  <label className="cms-checkbox">
                    <input
                      type="checkbox"
                      checked={Boolean(sc.featured)}
                      onChange={(e) => updateShowcase(sIdx, { featured: e.target.checked })}
                    />
                    <span>Full-width featured card</span>
                  </label>
                </div>
                <div className="cms-field">
                  <label className="cms-label">Description</label>
                  <textarea
                    rows={2}
                    value={sc.description}
                    onChange={(e) => updateShowcase(sIdx, { description: e.target.value })}
                    className="cms-textarea"
                  />
                </div>
                {sc.images.map((shot, iIdx) => (
                  <div key={iIdx} className="cms-nested-subrow">
                    <MediaUploadField
                      label={`Screen ${iIdx + 1}`}
                      value={shot.src}
                      onChange={(url) => {
                        const nextShots = [...sc.images];
                        nextShots[iIdx] = { ...nextShots[iIdx], src: url };
                        updateShowcase(sIdx, { images: nextShots });
                      }}
                      folder={`case-studies/${editing.slug || "draft"}`}
                      localMode={localMode}
                    />
                    <div className="cms-media-row">
                      <input
                        type="text"
                        value={shot.alt}
                        placeholder="Screen alt text"
                        onChange={(e) => {
                          const nextShots = [...sc.images];
                          nextShots[iIdx] = { ...nextShots[iIdx], alt: e.target.value };
                          updateShowcase(sIdx, { images: nextShots });
                        }}
                        className="cms-input"
                      />
                      <button
                        type="button"
                        className="btn btn--quiet cms-sm-btn"
                        onClick={() =>
                          updateShowcase(sIdx, {
                            images: sc.images.filter((_, k) => k !== iIdx),
                          })
                        }
                      >
                        Remove screen
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn--quiet cms-sm-btn"
                  onClick={() =>
                    updateShowcase(sIdx, {
                      images: [...sc.images, { src: "", alt: "" }],
                    })
                  }
                >
                  Add screen to group
                </button>
              </div>
            ))}
          </div>

          <div className="cms-subblock">
            <div className="cms-subblock-head">
              <h4>Action Links ({editing.links?.length ?? 0})</h4>
              <button
                type="button"
                className="btn btn--quiet cms-sm-btn"
                onClick={() =>
                  setEditing({
                    ...editing,
                    links: [...(editing.links ?? []), { label: "", href: "" }],
                  })
                }
              >
                Add link
              </button>
            </div>
            {(editing.links ?? []).map((link, idx) => (
              <div key={idx} className="cms-media-row">
                <input
                  type="text"
                  placeholder="Label (e.g. View source)"
                  value={link.label}
                  onChange={(e) => {
                    const next = [...(editing.links ?? [])];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setEditing({ ...editing, links: next });
                  }}
                  className="cms-input"
                />
                <input
                  type="url"
                  placeholder="https://..."
                  value={link.href}
                  onChange={(e) => {
                    const next = [...(editing.links ?? [])];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setEditing({ ...editing, links: next });
                  }}
                  className="cms-input"
                />
                <button
                  type="button"
                  className="btn btn--quiet cms-sm-btn"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      links: (editing.links ?? []).filter((_, i) => i !== idx),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="cms-checks">
            <label className="cms-checkbox">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>Published</span>
            </label>
          </div>

          <div className="cms-form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? "Saving..." : "Save case study"}
            </button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <div className="well cms-empty">
          <p>No case studies created yet.</p>
        </div>
      ) : (
        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead>
              <tr>
                <th>Case Study</th>
                <th>Media</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((cs) => (
                <tr key={cs.slug}>
                  <td>
                    <div className="cms-cell-title">{cs.name}</div>
                    <div className="cms-cell-sub num">/projects/{cs.slug}</div>
                  </td>
                  <td className="num">
                    {cs.showcases && cs.showcases.length > 0
                      ? `${cs.showcases.length} showcase groups`
                      : `${cs.images.length} images`}
                  </td>
                  <td>
                    <span className={`tag ${cs.published ? "tag--on" : "tag--out"}`}>
                      {cs.published ? "Published" : "Hidden"}
                    </span>
                  </td>
                  <td>
                    <div className="cms-row-actions">
                      <button
                        type="button"
                        className="btn btn--quiet cms-sm-btn"
                        onClick={() => openEditor(cs, false)}
                      >
                        Edit
                      </button>
                      {confirmDeleteSlug === cs.slug ? (
                        <>
                          <button
                            type="button"
                            className="btn cms-danger-btn cms-sm-btn"
                            onClick={() => void handleDelete(cs.slug)}
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            className="btn btn--quiet cms-sm-btn"
                            onClick={() => setConfirmDeleteSlug(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--quiet cms-sm-btn"
                          onClick={() => setConfirmDeleteSlug(cs.slug)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
