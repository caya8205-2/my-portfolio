import { useId, useState } from "react";
import { uploadMediaFile } from "../lib/supabase";

export default function MediaUploadField({
  label,
  value,
  onChange,
  folder,
  localMode,
  placeholder = "/folder/image.webp or https://...",
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: string;
  localMode: boolean;
  placeholder?: string;
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    setUploadNotice(null);

    if (localMode) {
      const objectUrl = URL.createObjectURL(file);
      onChange(objectUrl);
      setUploadNotice("Loaded in local browser memory only. Connect Supabase Storage to persist uploads.");
      return;
    }

    setUploading(true);
    try {
      const publicUrl = await uploadMediaFile(file, folder);
      onChange(publicUrl);
      setUploadNotice("Uploaded to Supabase Storage.");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="cms-field">
      <label htmlFor={inputId} className="cms-label">{label}</label>
      <div className="cms-media-row">
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="cms-input"
        />
        <label className="btn btn--quiet cms-upload-btn">
          <span>{uploading ? "Uploading..." : "Upload image"}</span>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleFile}
            className="cms-sr-file"
          />
        </label>
        {value && (
          <button
            type="button"
            className="btn btn--quiet cms-sm-btn"
            onClick={() => {
              onChange("");
              setUploadNotice(null);
              setUploadError(null);
            }}
          >
            Clear
          </button>
        )}
      </div>

      {value && (
        <div className="cms-media-preview">
          <img src={value} alt={label} width={320} height={180} />
        </div>
      )}

      {uploadNotice && <p className="cms-hint">{uploadNotice}</p>}
      {uploadError && <p className="cms-error-inline" role="alert">{uploadError}</p>}
    </div>
  );
}
