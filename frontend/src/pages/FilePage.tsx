import { useState, useEffect } from "react";
import { ListFiles, CreateFile } from "../../wailsjs/go/main/App";
import "../styles/file.css";

interface Props {
  dirPath: string;
  onBack: () => void;
}

function basename(p: string): string {
  const cleaned = p.replace(/[/\\]+$/, "");
  const i = Math.max(cleaned.lastIndexOf("/"), cleaned.lastIndexOf("\\"));
  return i === -1 ? cleaned : cleaned.slice(i + 1);
}

export default function FilePage({ dirPath, onBack }: Props) {
  const [files, setFiles] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [empty, setEmpty] = useState(false);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [fileName, setFileName] = useState("");
  const [createError, setCreateError] = useState("");

  function loadFiles() {
    setLoading(true);
    setError("");
    setEmpty(false);
    ListFiles(dirPath)
      .then((results) => {
        const list = results ?? [];
        setFiles(list);
        if (list.length === 0) {
          setEmpty(true);
        }
      })
      .catch((e: any) => {
        setError(e?.message ?? String(e));
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadFiles();
  }, [dirPath]);

  function handleCreate() {
    setFileName("");
    setCreateError("");
    setShowCreate(true);
  }

  async function confirmCreate() {
    setCreateError("");
    if (!fileName.trim()) {
      setCreateError("Name cannot be empty.");
      return;
    }
    try {
      await CreateFile(dirPath, fileName.trim());
      setShowCreate(false);
      setFileName("");
      loadFiles();
    } catch (e: any) {
      setCreateError(e?.message ?? String(e));
    }
  }

  function cancelCreate() {
    setShowCreate(false);
    setFileName("");
    setCreateError("");
  }

  return (
    <div className="file-root">
      {/* ── Left sidebar ──────────────────────── */}
      <div className="file-sidebar">
        <div className="file-sidebar-top">
          <button className="file-back-btn" onClick={onBack}>
            ← Back
          </button>
          <button className="file-create-btn" onClick={handleCreate}>
            New
          </button>
        </div>

        <div className="file-sb-path">{basename(dirPath)}</div>

        <div className="file-sb-list">
          {loading && <div className="file-loading">Loading…</div>}

          {error && <div className="file-error">{error}</div>}

          {empty && !loading && !error && (
            <div className="file-empty">No .txt files here.</div>
          )}

          {files.map((f) => (
            <div key={f} className="file-sb-item" title={f}>
              {basename(f)}
            </div>
          ))}
        </div>
      </div>

      {/* ── Right area (editing — TBD) ────────── */}
      <div className="file-main" />

      {/* ── Create Dialog ──────────────────────── */}
      {showCreate && (
        <div className="file-overlay" onClick={cancelCreate}>
          <div className="file-dialog" onClick={(e) => e.stopPropagation()}>
            <h3 className="file-dialog-title">New File</h3>
            <input
              className="file-dialog-input"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="File name…"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") confirmCreate();
                if (e.key === "Escape") cancelCreate();
              }}
            />
            {createError && <div className="file-dialog-error">{createError}</div>}
            <div className="file-dialog-actions">
              <button className="file-dialog-btn file-dialog-btn-cancel" onClick={cancelCreate}>
                Cancel
              </button>
              <button className="file-dialog-btn file-dialog-btn-confirm" onClick={confirmCreate}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
