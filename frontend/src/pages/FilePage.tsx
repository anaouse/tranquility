import { useState, useEffect, useRef } from "react";
import { ListFiles, CreateFile, ReadFile } from "../../wailsjs/go/main/App";
import CreateDialog from "../components/CreateDialog";
import EditArea from "../components/EditArea";
import "../styles/file.css";

interface Props {
  dirPath: string;
  onBack: () => void;
}

interface OpenFile {
  filePath: string;
  content: string;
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
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([]);
  const [dragFile, setDragFile] = useState<string | null>(null);
  const [dragOverMain, setDragOverMain] = useState(false);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);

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

  // ── Open / close files ────────────────────

  /** Click a file: if not open, replace the leftmost. If already open, do nothing. */
  function openFile(filePath: string) {
    if (openFiles.some((f) => f.filePath === filePath)) return;

    ReadFile(filePath)
      .then((content) => {
        setOpenFiles((prev) => {
          const newFile: OpenFile = { filePath, content: content ?? "" };
          if (prev.length === 0) return [newFile];
          const copy = [...prev];
          copy[0] = newFile;
          return copy;
        });
      })
      .catch((e: any) => {
        setError(e?.message ?? String(e));
      });
  }

  /** Drop a file at a specific index. If already open, do nothing. */
  function openFileAt(filePath: string, index: number) {
    if (openFiles.some((f) => f.filePath === filePath)) return;

    ReadFile(filePath)
      .then((content) => {
        setOpenFiles((prev) => {
          const newFile: OpenFile = { filePath, content: content ?? "" };
          const copy = [...prev];
          copy.splice(index, 0, newFile);
          return copy;
        });
      })
      .catch((e: any) => {
        setError(e?.message ?? String(e));
      });
  }

  function closeFile(filePath: string) {
    setOpenFiles((prev) => prev.filter((f) => f.filePath !== filePath));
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

  function handleDragEnter(e: React.DragEvent) {
    e.preventDefault();
    setDragOverMain(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    // Only reset when leaving the drop zone entirely (not entering a child)
    if ((e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) return;
    setDragOverMain(false);
    setDropIndex(null);
  }

  /** Determine insertion index from mouse X relative to EditArea wrappers. */
  function determineDropIndex(clientX: number): number {
    const mainEl = mainRef.current;
    if (!mainEl) return openFiles.length;
    const wrappers = mainEl.querySelectorAll(".file-edit-wrapper");
    if (wrappers.length === 0) return 0;
    for (let i = 0; i < wrappers.length; i++) {
      const rect = wrappers[i].getBoundingClientRect();
      const midX = rect.left + rect.width / 2;
      if (clientX < midX) return i;
    }
    return wrappers.length;
  }

  function handleDragOverMain(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDropIndex(determineDropIndex(e.clientX));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOverMain(false);
    setDragFile(null);
    setDropIndex(null);
    const filePath = e.dataTransfer.getData("text/plain");
    if (filePath) {
      const idx = determineDropIndex(e.clientX);
      openFileAt(filePath, idx);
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
              className={`file-sb-item${openFiles.some((of) => of.filePath === f) ? " file-sb-item--active" : ""}${dragFile === f ? " file-sb-item--dragging" : ""}`}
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
        ref={mainRef}
        className={`file-main${dragOverMain ? " file-main--drag-over" : ""}`}
        onDragOver={handleDragOverMain}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {openFiles.length === 0 ? (
          <div className="file-main-placeholder">
            Select or drag a file from the sidebar to start editing.
          </div>
        ) : (
          <>
            {openFiles.map((f, i) => (
              <div
                key={f.filePath}
                className={`file-edit-wrapper${dropIndex === i ? " file-edit-wrapper--drop-before" : ""}`}
              >
                {dropIndex === i && <div className="file-drop-indicator" />}
                <EditArea
                  filePath={f.filePath}
                  content={f.content}
                  onClose={() => closeFile(f.filePath)}
                />
              </div>
            ))}
            {dropIndex === openFiles.length && openFiles.length > 0 && (
              <div className="file-drop-indicator file-drop-indicator--end" />
            )}
          </>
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
