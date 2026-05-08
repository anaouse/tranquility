import { useState, useEffect } from "react";
import { ListFiles, CreateFile, ReadFile } from "../../wailsjs/go/main/App";
import CreateDialog from "../components/CreateDialog";
import EditArea from "../components/EditArea";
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
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState("");
  const [loadingContent, setLoadingContent] = useState(false);
  const [dragFile, setDragFile] = useState<string | null>(null);
  const [dragOverMain, setDragOverMain] = useState(false);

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

  function openFile(filePath: string) {
    setSelectedFile(filePath);
    setLoadingContent(true);
    ReadFile(filePath)
      .then((content) => {
        setFileContent(content ?? "");
      })
      .catch((e: any) => {
        setFileContent("");
        setError(e?.message ?? String(e));
      })
      .finally(() => setLoadingContent(false));
  }

  function handleFileClick(filePath: string) {
    openFile(filePath);
  }

  // ── Drag & drop ────────────────────────────

  function handleDragStart(e: React.DragEvent, filePath: string) {
    setDragFile(filePath);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", filePath);
  }

  function handleDragEnd() {
    setDragFile(null);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  function handleDragEnter(e: React.DragEvent) {
    e.preventDefault();
    setDragOverMain(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    // Only reset when leaving the drop zone entirely (not entering a child)
    if ((e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) return;
    setDragOverMain(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOverMain(false);
    setDragFile(null);
    const filePath = e.dataTransfer.getData("text/plain");
    if (filePath) {
      openFile(filePath);
    }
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
            <div
              key={f}
              className={`file-sb-item${selectedFile === f ? " file-sb-item--active" : ""}${dragFile === f ? " file-sb-item--dragging" : ""}`}
              title={f}
              draggable
              onClick={() => handleFileClick(f)}
              onDragStart={(e) => handleDragStart(e, f)}
              onDragEnd={handleDragEnd}
            >
              {basename(f)}
            </div>
          ))}
        </div>
      </div>

      {/* ── Right area ────────────────────────── */}
      <div
        className={`file-main${dragOverMain ? " file-main--drag-over" : ""}`}
        onDragOver={handleDragOver}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {loadingContent ? (
          <div className="file-loading">Loading…</div>
        ) : (
          <EditArea
            filePath={selectedFile}
            content={fileContent}
            onClose={() => {
              setSelectedFile(null);
              setFileContent("");
            }}
          />
        )}
      </div>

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
