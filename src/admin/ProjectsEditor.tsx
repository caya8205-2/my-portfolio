import { useState } from "react";
import { slugify } from "../lib/markdown";
import {
  deleteProject as deleteRemoteProject,
  reorderProjects as reorderRemoteProjects,
  upsertProject as upsertRemoteProject,
} from "../lib/supabase";
import { ProjectCategory, ProjectRecord } from "../types/cms";
import MediaUploadField from "./MediaUploadField";

function createBlankProject(nextOrder: number): ProjectRecord {
  return {
    id: `local-${Date.now()}`,
    slug: "",
    name: "",
    description: "",
    tags: [],
    status: "Personal",
    year: String(new Date().getFullYear()),
    category: "rust",
    image: "",
    image_alt: "",
    website_url: "",
    github_url: "",
    case_study_slug: "",
    featured: false,
    featured_summary: "",
    sort_order: nextOrder,
    published: true,
  };
}

export default function ProjectsEditor({
  projects,
  caseStudySlugs,
  localMode,
  onChangeProjects,
}: {
  projects: ProjectRecord[];
  caseStudySlugs: string[];
  localMode: boolean;
  onChangeProjects: (next: ProjectRecord[]) => void;
}) {
  const sorted = [...projects].sort((a, b) => a.sort_order - b.sort_order);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [tagsText, setTagsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const openEditor = (project: ProjectRecord) => {
    setEditing({ ...project });
    setTagsText(project.tags.join(", "));
    setStatusMessage(null);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const cleanName = editing.name.trim();
    const cleanSlug = (editing.slug.trim() || slugify(cleanName)).trim();
    if (!cleanName || !cleanSlug) {
      setStatusMessage({ kind: "err", text: "Project name and slug are required." });
      return;
    }

    const record: ProjectRecord = {
      ...editing,
      name: cleanName,
      slug: cleanSlug,
      description: editing.description.trim(),
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      status: editing.status.trim() || "Personal",
      year: editing.year.trim() || "2026",
      image: editing.image?.trim() || undefined,
      image_alt: editing.image_alt?.trim() || undefined,
      website_url: editing.website_url?.trim() || undefined,
      github_url: editing.github_url?.trim() || undefined,
      case_study_slug: editing.case_study_slug?.trim() || undefined,
      featured_summary: editing.featured_summary?.trim() || undefined,
    };

    setSaving(true);
    setStatusMessage(null);
    try {
      const saved = localMode ? record : await upsertRemoteProject(record);
      const existsIndex = projects.findIndex((p) => p.id === editing.id || p.slug === saved.slug);
      const updatedList =
        existsIndex >= 0
          ? projects.map((p, idx) => (idx === existsIndex ? saved : p))
          : [...projects, saved];
      onChangeProjects(updatedList);
      setEditing(null);
      setStatusMessage({
        kind: "ok",
        text: localMode
          ? `Saved "${saved.name}" in local preview.`
          : `Saved "${saved.name}" to Supabase.`,
      });
    } catch (err) {
      setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to save project." });
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (project: ProjectRecord, field: "featured" | "published") => {
    if (field === "featured" && !project.featured && !project.image) {
      setStatusMessage({
        kind: "err",
        text: `Add a screenshot image to "${project.name}" before featuring it in Hero tabs.`,
      });
      return;
    }
    const nextRecord: ProjectRecord = {
      ...project,
      [field]: !project[field],
    };
    setStatusMessage(null);
    try {
      const saved = localMode ? nextRecord : await upsertRemoteProject(nextRecord);
      onChangeProjects(projects.map((p) => (p.id === project.id ? saved : p)));
      setStatusMessage({
        kind: "ok",
        text: `Updated "${saved.name}" (${field}: ${saved[field] ? "on" : "off"}).`,
      });
    } catch (err) {
      setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to update project." });
    }
  };

  const moveRow = async (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;
    const copy = [...sorted];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    const renumbered = copy.map((item, idx) => ({ ...item, sort_order: idx + 1 }));
    onChangeProjects(renumbered);
    if (!localMode) {
      try {
        await reorderRemoteProjects(renumbered);
      } catch (err) {
        setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to persist order." });
      }
    }
  };

  const confirmDelete = async (project: ProjectRecord) => {
    setStatusMessage(null);
    try {
      if (!localMode && !project.id.startsWith("default-") && !project.id.startsWith("local-")) {
        await deleteRemoteProject(project.id);
      }
      onChangeProjects(projects.filter((p) => p.id !== project.id));
      setConfirmDeleteId(null);
      setStatusMessage({ kind: "ok", text: `Deleted "${project.name}".` });
    } catch (err) {
      setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to delete project." });
    }
  };

  return (
    <section className="cms-panel" aria-label="Manage projects">
      <div className="cms-panel-head">
        <div>
          <h2>Projects & Featured Builds</h2>
          <p className="cms-muted-copy">
            Projects with an image render as visual showcase cards; projects without an image render in Engineering index. Featured projects with images appear in Hero tabs.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--primary cms-sm-btn"
          onClick={() => openEditor(createBlankProject(sorted.length + 1))}
        >
          New project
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
            <h3>{projects.some((p) => p.id === editing.id) ? `Edit ${editing.name}` : "Create project"}</h3>
            <button type="button" className="btn btn--quiet cms-sm-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>

          <div className="cms-grid-2">
            <div className="cms-field">
              <label htmlFor="proj-name" className="cms-label">Project name</label>
              <input
                id="proj-name"
                type="text"
                required
                value={editing.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setEditing((prev) =>
                    prev
                      ? {
                          ...prev,
                          name,
                          slug: prev.id.startsWith("local-") && !prev.slug ? slugify(name) : prev.slug,
                        }
                      : null
                  );
                }}
                className="cms-input"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="proj-slug" className="cms-label">Slug</label>
              <input
                id="proj-slug"
                type="text"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                placeholder="my-project"
                className="cms-input num"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="proj-category" className="cms-label">Category</label>
              <select
                id="proj-category"
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value as ProjectCategory })}
                className="cms-input"
              >
                <option value="rust">Systems & CLI</option>
                <option value="web">Web & ERP</option>
                <option value="ai">AI & Agents</option>
              </select>
            </div>

            <div className="cms-field">
              <label htmlFor="proj-status" className="cms-label">Status label</label>
              <input
                id="proj-status"
                type="text"
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                placeholder="Personal / Open Source"
                className="cms-input"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="proj-year" className="cms-label">Year</label>
              <input
                id="proj-year"
                type="text"
                value={editing.year}
                onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                className="cms-input num"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="proj-case" className="cms-label">Linked case study slug (optional)</label>
              <input
                id="proj-case"
                type="text"
                list="case-study-slug-list"
                value={editing.case_study_slug || ""}
                onChange={(e) => setEditing({ ...editing, case_study_slug: e.target.value })}
                placeholder="noctune"
                className="cms-input num"
              />
              <datalist id="case-study-slug-list">
                {caseStudySlugs.map((slug) => (
                  <option key={slug} value={slug} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="cms-field">
            <label htmlFor="proj-desc" className="cms-label">Description</label>
            <textarea
              id="proj-desc"
              rows={3}
              required
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="cms-textarea"
            />
          </div>

          <div className="cms-field">
            <label htmlFor="proj-tags" className="cms-label">
              Tech stack tags (comma-separated, first 4 show on cards & index)
            </label>
            <input
              id="proj-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Rust, TypeScript, React, SQLite"
              className="cms-input"
            />
          </div>

          <div className="cms-grid-2">
            <div className="cms-field">
              <label htmlFor="proj-web" className="cms-label">Website URL (optional)</label>
              <input
                id="proj-web"
                type="url"
                value={editing.website_url || ""}
                onChange={(e) => setEditing({ ...editing, website_url: e.target.value })}
                placeholder="https://..."
                className="cms-input"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="proj-gh" className="cms-label">GitHub URL (optional)</label>
              <input
                id="proj-gh"
                type="url"
                value={editing.github_url || ""}
                onChange={(e) => setEditing({ ...editing, github_url: e.target.value })}
                placeholder="https://github.com/..."
                className="cms-input"
              />
            </div>
          </div>

          <MediaUploadField
            label="Cover screenshot (leave blank to place in Engineering index)"
            value={editing.image || ""}
            onChange={(url) => setEditing({ ...editing, image: url })}
            folder="projects"
            localMode={localMode}
          />

          <div className="cms-field">
            <label htmlFor="proj-alt" className="cms-label">Screenshot alt text</label>
            <input
              id="proj-alt"
              type="text"
              value={editing.image_alt || ""}
              onChange={(e) => setEditing({ ...editing, image_alt: e.target.value })}
              className="cms-input"
            />
          </div>

          <div className="cms-field">
            <label htmlFor="proj-feat-sum" className="cms-label">Hero featured summary (shown when Featured in Hero)</label>
            <input
              id="proj-feat-sum"
              type="text"
              value={editing.featured_summary || ""}
              onChange={(e) => setEditing({ ...editing, featured_summary: e.target.value })}
              placeholder="Short 1-sentence summary for the Hero caption"
              className="cms-input"
            />
          </div>

          <div className="cms-checks">
            <label className="cms-checkbox">
              <input
                type="checkbox"
                checked={editing.featured}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              <span>Featured in Hero stage (requires cover screenshot)</span>
            </label>
            <label className="cms-checkbox">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>Published on portfolio</span>
            </label>
          </div>

          <div className="cms-form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? "Saving..." : "Save project"}
            </button>
          </div>
        </form>
      )}

      {sorted.length === 0 ? (
        <div className="well cms-empty">
          <p>No projects in the list yet.</p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => openEditor(createBlankProject(1))}
          >
            Add first project
          </button>
        </div>
      ) : (
        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Project</th>
                <th>Display</th>
                <th>Featured</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((p, idx) => (
                <tr key={p.id || p.slug}>
                  <td className="num">
                    <div className="cms-order-btns">
                      <button
                        type="button"
                        className="cms-icon-btn"
                        disabled={idx === 0}
                        onClick={() => void moveRow(idx, -1)}
                        aria-label={`Move ${p.name} up`}
                      >
                        Up
                      </button>
                      <span>{String(idx + 1).padStart(2, "0")}</span>
                      <button
                        type="button"
                        className="cms-icon-btn"
                        disabled={idx === sorted.length - 1}
                        onClick={() => void moveRow(idx, 1)}
                        aria-label={`Move ${p.name} down`}
                      >
                        Down
                      </button>
                    </div>
                  </td>
                  <td>
                    <div className="cms-cell-title">{p.name}</div>
                    <div className="cms-cell-sub num">{p.slug}</div>
                  </td>
                  <td>
                    <span className="tag tag--out">{p.image ? "Visual card" : "Engineering index"}</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`tag ${p.featured ? "tag--in" : "tag--out"} cms-toggle-tag`}
                      onClick={() => void quickToggle(p, "featured")}
                    >
                      {p.featured ? "Featured" : "Standard"}
                    </button>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`tag ${p.published ? "tag--on" : "tag--out"} cms-toggle-tag`}
                      onClick={() => void quickToggle(p, "published")}
                    >
                      {p.published ? "Published" : "Hidden"}
                    </button>
                  </td>
                  <td>
                    <div className="cms-row-actions">
                      <button
                        type="button"
                        className="btn btn--quiet cms-sm-btn"
                        onClick={() => openEditor(p)}
                      >
                        Edit
                      </button>
                      {confirmDeleteId === p.id ? (
                        <>
                          <button
                            type="button"
                            className="btn cms-danger-btn cms-sm-btn"
                            onClick={() => void confirmDelete(p)}
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            className="btn btn--quiet cms-sm-btn"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--quiet cms-sm-btn"
                          onClick={() => setConfirmDeleteId(p.id)}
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
