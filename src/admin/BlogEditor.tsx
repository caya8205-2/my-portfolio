import { useState } from "react";
import { estimateReadingMinutes, renderMarkdown, slugify } from "../lib/markdown";
import { deletePost as deleteRemotePost, upsertPost as upsertRemotePost } from "../lib/supabase";
import { BlogCoverImage, BlogPostRecord } from "../types/cms";
import MediaUploadField from "./MediaUploadField";

function createBlankPost(): BlogPostRecord {
  const now = new Date().toISOString();
  return {
    id: `local-${Date.now()}`,
    slug: "",
    title: "",
    excerpt: "",
    content_md: "",
    cover_image: "",
    cover_alt: "",
    cover_images: [],
    tags: [],
    published: false,
    published_at: now,
    created_at: now,
    updated_at: now,
  };
}

export default function BlogEditor({
  posts,
  localMode,
  onChangePosts,
}: {
  posts: BlogPostRecord[];
  localMode: boolean;
  onChangePosts: (next: BlogPostRecord[]) => void;
}) {
  const [filterStatus, setFilterStatus] = useState<"all" | "published" | "draft">("all");
  const [editing, setEditing] = useState<BlogPostRecord | null>(null);
  const [tagsText, setTagsText] = useState("");
  const [editorMode, setEditorMode] = useState<"write" | "preview" | "split">("split");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [dragArmedIdx, setDragArmedIdx] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const visiblePosts = posts.filter((p) => {
    if (filterStatus === "published") return p.published;
    if (filterStatus === "draft") return !p.published;
    return true;
  });

  const openEditor = (post: BlogPostRecord) => {
    const existingGallery =
      post.cover_images && post.cover_images.length > 0
        ? post.cover_images.map((img) => ({ ...img }))
        : post.cover_image
          ? [{ src: post.cover_image, alt: post.cover_alt || "", caption: post.cover_alt || "" }]
          : [];
    setEditing({ ...post, cover_images: existingGallery });
    setTagsText(post.tags.join(", "));
    setStatusMessage(null);
  };

  const moveCoverImage = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return;
    setEditing((prev) => {
      if (!prev) return prev;
      const list = [...(prev.cover_images ?? [])];
      if (from >= list.length || to >= list.length) return prev;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      return { ...prev, cover_images: list };
    });
  };

  const updateCoverImage = (idx: number, patch: Partial<BlogCoverImage>) => {
    setEditing((prev) => {
      if (!prev) return prev;
      const list = [...(prev.cover_images ?? [])];
      if (!list[idx]) return prev;
      list[idx] = { ...list[idx], ...patch };
      return { ...prev, cover_images: list };
    });
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const cleanTitle = editing.title.trim();
    const cleanSlug = (editing.slug.trim() || slugify(cleanTitle)).trim();
    if (!cleanTitle || !cleanSlug) {
      setStatusMessage({ kind: "err", text: "Title and slug are required." });
      return;
    }

    const cleanedImages: BlogCoverImage[] = (editing.cover_images ?? [])
      .map((img) => ({
        src: img.src.trim(),
        alt: img.alt.trim(),
        caption: img.caption?.trim() || undefined,
      }))
      .filter((img) => Boolean(img.src));

    const now = new Date().toISOString();
    const record: BlogPostRecord = {
      ...editing,
      title: cleanTitle,
      slug: cleanSlug,
      excerpt: editing.excerpt.trim(),
      content_md: editing.content_md,
      cover_image: cleanedImages[0]?.src,
      cover_alt: cleanedImages[0]?.alt || cleanedImages[0]?.caption,
      cover_images: cleanedImages,
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      published_at: editing.published ? editing.published_at || now : editing.published_at,
      updated_at: now,
    };

    setSaving(true);
    setStatusMessage(null);
    try {
      const saved = localMode ? record : await upsertRemotePost(record);
      const existsIndex = posts.findIndex((p) => p.id === editing.id || p.slug === saved.slug);
      const next =
        existsIndex >= 0
          ? posts.map((p, idx) => (idx === existsIndex ? saved : p))
          : [saved, ...posts];
      onChangePosts(next);
      setEditing(null);
      setStatusMessage({
        kind: "ok",
        text: localMode
          ? `Saved "${saved.title}" in local preview.`
          : `Saved "${saved.title}" to Supabase.`,
      });
    } catch (err) {
      setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to save post." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: BlogPostRecord) => {
    setStatusMessage(null);
    try {
      if (!localMode && post.id && !post.id.startsWith("local-")) {
        await deleteRemotePost(post.id);
      }
      onChangePosts(posts.filter((p) => p.id !== post.id));
      setConfirmDeleteId(null);
      setStatusMessage({ kind: "ok", text: `Deleted "${post.title}".` });
    } catch (err) {
      setStatusMessage({ kind: "err", text: err instanceof Error ? err.message : "Failed to delete post." });
    }
  };

  return (
    <section className="cms-panel" aria-label="Manage blog posts">
      <div className="cms-panel-head">
        <div>
          <h2>Blog & Engineering Notes</h2>
          <p className="cms-muted-copy">
            Write articles in Markdown with live editorial preview. Published posts appear at /blog and /blog/:slug.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--primary cms-sm-btn"
          onClick={() => openEditor(createBlankPost())}
        >
          New post
        </button>
      </div>

      <div className="cms-filter-bar" role="group" aria-label="Filter posts by status">
        {(["all", "published", "draft"] as const).map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={filterStatus === status}
            className={`filter-chip ${filterStatus === status ? "tag tag--on" : "tag tag--out"}`}
            onClick={() => setFilterStatus(status)}
          >
            <span>{status === "all" ? "All" : status === "published" ? "Published" : "Drafts"}</span>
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

      {editing && (
        <form onSubmit={handleSave} className="cms-form-card">
          <div className="cms-form-head">
            <h3>{posts.some((p) => p.id === editing.id) ? `Edit "${editing.title}"` : "New blog post"}</h3>
            <button type="button" className="btn btn--quiet cms-sm-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>

          <div className="cms-grid-2">
            <div className="cms-field">
              <label htmlFor="post-title" className="cms-label">Post title</label>
              <input
                id="post-title"
                type="text"
                required
                value={editing.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setEditing((prev) =>
                    prev
                      ? {
                          ...prev,
                          title,
                          slug: prev.id.startsWith("local-") && !prev.slug ? slugify(title) : prev.slug,
                        }
                      : null
                  );
                }}
                placeholder="Porting YouTube.js to Async Rust"
                className="cms-input"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="post-slug" className="cms-label">URL slug (/blog/...)</label>
              <input
                id="post-slug"
                type="text"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                placeholder="porting-youtubejs-to-rust"
                className="cms-input num"
              />
            </div>
          </div>

          <div className="cms-field">
            <label htmlFor="post-excerpt" className="cms-label">Excerpt / Summary</label>
            <textarea
              id="post-excerpt"
              rows={2}
              value={editing.excerpt}
              onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
              placeholder="Short 1 to 2 sentence summary shown on /blog index."
              className="cms-textarea"
            />
          </div>

          <div className="cms-grid-2">
            <div className="cms-field">
              <label htmlFor="post-tags" className="cms-label">Tags (comma-separated)</label>
              <input
                id="post-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Rust, Architecture, Systems"
                className="cms-input"
              />
            </div>

            <div className="cms-field">
              <label htmlFor="post-date" className="cms-label">Publish date (YYYY-MM-DD)</label>
              <input
                id="post-date"
                type="date"
                value={(editing.published_at || new Date().toISOString()).slice(0, 10)}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    published_at: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                  })
                }
                className="cms-input num"
              />
            </div>
          </div>

          <div className="cms-subblock">
            <div className="cms-subblock-head">
              <div>
                <h4 className="cms-label">Cover Images & Comparison Gallery ({editing.cover_images?.length ?? 0})</h4>
                <p className="cms-hint">Add 1 image for a single cover, or 2+ images for a side-by-side comparison gallery.</p>
              </div>
              <button
                type="button"
                className="btn btn--quiet cms-sm-btn"
                onClick={() =>
                  setEditing({
                    ...editing,
                    cover_images: [...(editing.cover_images ?? []), { src: "", alt: "", caption: "" }],
                  })
                }
              >
                Add image
              </button>
            </div>

            {(editing.cover_images ?? []).map((img, idx) => {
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
                      moveCoverImage(sourceIdx, idx);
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
                      <span>Image {String(idx + 1).padStart(2, "0")}</span>
                    </span>
                    <div className="cms-row-actions">
                      <button
                        type="button"
                        className="cms-icon-btn"
                        disabled={idx === 0}
                        aria-label={`Move image ${idx + 1} up`}
                        onClick={() => moveCoverImage(idx, idx - 1)}
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        className="cms-icon-btn"
                        disabled={idx === (editing.cover_images?.length ?? 1) - 1}
                        aria-label={`Move image ${idx + 1} down`}
                        onClick={() => moveCoverImage(idx, idx + 1)}
                      >
                        Down
                      </button>
                      <button
                        type="button"
                        className="btn btn--quiet cms-sm-btn"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            cover_images: (editing.cover_images ?? []).filter((_, i) => i !== idx),
                          })
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <MediaUploadField
                    label={`Cover image ${idx + 1}`}
                    value={img.src}
                    onChange={(url) => updateCoverImage(idx, { src: url })}
                    folder={`blog/${editing.slug || "draft"}`}
                    localMode={localMode}
                  />

                  <div className="cms-grid-2">
                    <div className="cms-field">
                      <label className="cms-label">Alt text</label>
                      <input
                        type="text"
                        value={img.alt}
                        onChange={(e) => updateCoverImage(idx, { alt: e.target.value })}
                        placeholder="Screenshot description for accessibility"
                        className="cms-input"
                      />
                    </div>
                    <div className="cms-field">
                      <label className="cms-label">Caption (optional)</label>
                      <input
                        type="text"
                        value={img.caption || ""}
                        onChange={(e) => updateCoverImage(idx, { caption: e.target.value })}
                        placeholder="Onyx Player (Electron) vs Noctune (Tauri)"
                        className="cms-input"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cms-field">
            <div className="cms-md-toolbar">
              <label htmlFor="post-md" className="cms-label">
                Markdown content ({estimateReadingMinutes(editing.content_md)} min read)
              </label>
              <div className="cms-mode-switch" role="group" aria-label="Markdown editor view">
                {(["write", "split", "preview"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={editorMode === m}
                    className={`cms-mode-btn ${editorMode === m ? "is-active" : ""}`}
                    onClick={() => setEditorMode(m)}
                  >
                    {m === "write" ? "Write" : m === "split" ? "Split" : "Preview"}
                  </button>
                ))}
              </div>
            </div>

            <div className={`cms-md-grid cms-md-grid--${editorMode}`}>
              {editorMode !== "preview" && (
                <textarea
                  id="post-md"
                  rows={14}
                  value={editing.content_md}
                  onChange={(e) => setEditing({ ...editing, content_md: e.target.value })}
                  placeholder={"## Why build it\n\nWrite paragraphs, `inline code`, [links](https://example.com), lists, and fenced code blocks."}
                  className="cms-textarea cms-textarea--code"
                />
              )}
              {editorMode !== "write" && (
                <div className="cms-md-preview" aria-label="Live Markdown preview">
                  {editing.content_md.trim() ? (
                    <div className="blog-prose">{renderMarkdown(editing.content_md)}</div>
                  ) : (
                    <p className="cms-muted-copy">Markdown preview appears here as you type.</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="cms-checks">
            <label className="cms-checkbox">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>Published (visible on /blog)</span>
            </label>
          </div>

          <div className="cms-form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? "Saving..." : editing.published ? "Save & publish" : "Save draft"}
            </button>
          </div>
        </form>
      )}

      {visiblePosts.length === 0 ? (
        <div className="well cms-empty">
          <p>No blog posts found for this filter.</p>
          <button type="button" className="btn btn--primary" onClick={() => openEditor(createBlankPost())}>
            Write first post
          </button>
        </div>
      ) : (
        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visiblePosts.map((post) => (
                <tr key={post.id || post.slug}>
                  <td>
                    <div className="cms-cell-title">{post.title}</div>
                    <div className="cms-cell-sub num">/blog/{post.slug}</div>
                  </td>
                  <td>
                    <span className={`tag ${post.published ? "tag--on" : "tag--out"}`}>
                      {post.published ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="num">
                    {(post.published_at || post.created_at || "").slice(0, 10) || "Unscheduled"}
                  </td>
                  <td>
                    <div className="cms-row-actions">
                      <button
                        type="button"
                        className="btn btn--quiet cms-sm-btn"
                        onClick={() => openEditor(post)}
                      >
                        Edit
                      </button>
                      {confirmDeleteId === post.id ? (
                        <>
                          <button
                            type="button"
                            className="btn cms-danger-btn cms-sm-btn"
                            onClick={() => void handleDelete(post)}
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
                          onClick={() => setConfirmDeleteId(post.id)}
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
