import { useState, useEffect } from "react";
import { ListFiles, CreateFile } from "../../wailsjs/go/main/App";
import CreateDialog from "../components/CreateDialog";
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
    setShowCreate(true);
  }

  async function confirmCreate(name: string) {
    await CreateFile(dirPath, name);
    setShowCreate(false);
    loadFiles();
  }

  function cancelCreate() {
    setShowCreate(false);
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

      <CreateDialog
        visible={showCreate}
        title="New File"
        placeholder="File name…"
        onConfirm={confirmCreate}
        onCancel={cancelCreate}
      />
    </div>
  );
}
