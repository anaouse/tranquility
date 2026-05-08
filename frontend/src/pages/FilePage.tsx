import { useState, useEffect, useRef, useCallback } from "react";
import { ListFiles, CreateFile, ReadFile } from "../../wailsjs/go/main/App";
import CreateDialog from "../components/CreateDialog";
import EditArea, { type EditAreaHandle } from "../components/EditArea";
import "../styles/file.css";

interface Props {
  dirPath: string;
  onBack: () => void;
  sidebarOpen: boolean;
  initialOpenFiles: string[];
  onSidebarToggle: (open: boolean) => void;
  onLayoutChange: (filePaths: string[]) => void;
}

interface OpenFile {
  filePath: string;
  content: string;
}

function basename(p: string): string {
  const clean = p.replace(/[/\\]+$/, "");
  const i = Math.max(clean.lastIndexOf("/"), clean.lastIndexOf("\\"));
  return i === -1 ? clean : clean.slice(i + 1);
}

export default function FilePage({
  dirPath,
  onBack,
  sidebarOpen,
  initialOpenFiles,
  onSidebarToggle,
  onLayoutChange,
}: Props) {
  const [files, setFiles] = useState<string[]>([]);
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([]);
  const [dragFile, setDragFile] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [status, setStatus] = useState<"loading" | "empty" | "error" | "ok">(
    "loading",
  );
  const [error, setError] = useState("");

  const mainRef = useRef<HTMLDivElement>(null);
  const initDone = useRef(false);
  const editAreaRefs = useRef<Map<string, EditAreaHandle>>(new Map());
  const focusedIndexRef = useRef<number>(-1);

  // ── Alt+Arrow pane switching ───────────────────────────────────────────

  const switchPane = useCallback(
    (dir: 1 | -1) => {
      if (openFiles.length <= 1) return;
      const current = focusedIndexRef.current;
      const next =
        current < 0
          ? dir === 1
            ? 0
            : openFiles.length - 1
          : (current + dir + openFiles.length) % openFiles.length;
      focusedIndexRef.current = next;
      const fp = openFiles[next]?.filePath;
      if (fp) {
        const handle = editAreaRefs.current.get(fp);
        handle?.focusAtCursor();
      }
    },
    [openFiles],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || openFiles.length <= 1) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        switchPane(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        switchPane(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [switchPane, openFiles.length]);

  // ── File list ─────────────────────────────────────────────────────────────

  const loadFiles = useCallback(() => {
    setStatus("loading");
    setError("");
    ListFiles(dirPath)
      .then((results) => {
        const list = results ?? [];
        setFiles(list);
        setStatus(list.length === 0 ? "empty" : "ok");
      })
      .catch((e: any) => {
        setError(e?.message ?? String(e));
        setStatus("error");
      });
  }, [dirPath]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  // ── Open initial files on mount (restore previous session layout) ────────

  useEffect(() => {
    if (initDone.current || initialOpenFiles.length === 0) return;
    initDone.current = true;

    (async () => {
      const toOpen: OpenFile[] = [];
      for (const fp of initialOpenFiles) {
        try {
          const content = (await ReadFile(fp)) ?? "";
          toOpen.push({ filePath: fp, content });
        } catch {
          // File no longer exists — skip gracefully
        }
      }
      if (toOpen.length > 0) {
        setOpenFiles(toOpen);
      }
    })();
  }, [initialOpenFiles]);

  // ── Report layout changes upward ─────────────────────────────────────────

  const prevLayoutRef = useRef<string>("");
  useEffect(() => {
    const key = openFiles.map((f) => f.filePath).join("|");
    if (key !== prevLayoutRef.current) {
      prevLayoutRef.current = key;
      onLayoutChange(openFiles.map((f) => f.filePath));
    }
  }, [openFiles, onLayoutChange]);

  // ── Open / close helpers ──────────────────────────────────────────────────

  const isOpen = (filePath: string) =>
    openFiles.some((f) => f.filePath === filePath);

  async function readAndInsert(
    filePath: string,
    insertFn: (prev: OpenFile[], next: OpenFile) => OpenFile[],
  ) {
    if (isOpen(filePath)) return;
    try {
      const content = (await ReadFile(filePath)) ?? "";
      setOpenFiles((prev) => {
        if (prev.some((f) => f.filePath === filePath)) return prev; // race guard
        return insertFn(prev, { filePath, content });
      });
    } catch (e: any) {
      setError(e?.message ?? String(e));
    }
  }

  /** Click: replace leftmost pane (or fill empty area). */
  function openFile(filePath: string) {
    readAndInsert(filePath, (prev, next) =>
      prev.length === 0 ? [next] : [next, ...prev.slice(1)],
    );
  }

  /** Drop: insert at computed position. */
  function openFileAt(filePath: string, index: number) {
    readAndInsert(filePath, (prev, next) => {
      const copy = [...prev];
      copy.splice(index, 0, next);
      return copy;
    });
  }

  function closeFile(filePath: string) {
    setOpenFiles((prev) => prev.filter((f) => f.filePath !== filePath));
  }

  // ── Drag & drop ───────────────────────────────────────────────────────────

  function getDropIndex(clientX: number): number {
    const panes = mainRef.current?.querySelectorAll<HTMLElement>(".edit-pane");
    if (!panes?.length) return 0;
    for (let i = 0; i < panes.length; i++) {
      const { left, width } = panes[i].getBoundingClientRect();
      if (clientX < left + width / 2) return i;
    }
    return panes.length;
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOver(true);
    setDropIndex(getDropIndex(e.clientX));
  }

  function handleDragLeave(e: React.DragEvent) {
    if ((e.currentTarget as HTMLElement).contains(e.relatedTarget as Node))
      return;
    setDragOver(false);
    setDropIndex(null);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const filePath = e.dataTransfer.getData("text/plain");
    const idx = getDropIndex(e.clientX);
    setDragOver(false);
    setDragFile(null);
    setDropIndex(null);
    if (filePath) openFileAt(filePath, idx);
  }

  // ── Create dialog ─────────────────────────────────────────────────────────

  async function confirmCreate(name: string) {
    await CreateFile(dirPath, name);
    setShowCreate(false);
    loadFiles();
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const cx = (...parts: (string | false | null | undefined)[]) =>
    parts.filter(Boolean).join(" ");

  return (
    <div className="file-root">
      {/* ── Sidebar ──────────────────────────────────── */}
      {sidebarOpen ? (
        <aside className="file-sidebar">
          <div className="file-sidebar-top">
            <button className="file-back-btn" onClick={onBack}>
              ←
            </button>
            <button
              className="file-create-btn"
              onClick={() => setShowCreate(true)}
            >
              New
            </button>
            <button
              className="file-toggle-btn"
              onClick={() => onSidebarToggle(false)}
              title="Hide sidebar"
            >
              &lt;
            </button>
          </div>

          <div className="file-sb-path">{basename(dirPath)}</div>

          <div className="file-sb-list">
            {status === "loading" && <p className="file-status">Loading…</p>}
            {status === "error" && (
              <p className="file-status file-status--error">{error}</p>
            )}
            {status === "empty" && (
              <p className="file-status">No .txt files here.</p>
            )}

            {files.map((f) => (
              <div
                key={f}
                title={f}
                draggable
                className={cx(
                  "file-sb-item",
                  isOpen(f) && "file-sb-item--active",
                  dragFile === f && "file-sb-item--dragging",
                )}
                onClick={() => openFile(f)}
                onDragStart={(e) => {
                  setDragFile(f);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", f);
                }}
                onDragEnd={() => setDragFile(null)}
              >
                {basename(f)}
              </div>
            ))}
          </div>
        </aside>
      ) : (
        <aside className="file-sidebar file-sidebar--collapsed">
          <button
            className="file-toggle-btn file-toggle-btn--expand"
            onClick={() => onSidebarToggle(true)}
            title="Show sidebar"
          >
            &gt;
          </button>
        </aside>
      )}

      {/* ── Main edit area ───────────────────────────── */}
      <main
        ref={mainRef}
        className={cx("file-main", dragOver && "file-main--drag-over")}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {openFiles.length === 0 ? (
          <p className="file-placeholder">
            Select or drag a file to start editing.
          </p>
        ) : (
          openFiles.map((f, i) => (
            <div
              key={f.filePath}
              className={cx(
                "edit-pane",
                dropIndex === i && "edit-pane--drop-before",
              )}
            >
              <EditArea
                ref={(el) => {
                  if (el) editAreaRefs.current.set(f.filePath, el);
                  else editAreaRefs.current.delete(f.filePath);
                }}
                filePath={f.filePath}
                content={f.content}
                onClose={() => closeFile(f.filePath)}
                onFocus={() => {
                  focusedIndexRef.current = i;
                }}
              />
            </div>
          ))
        )}

        {dropIndex === openFiles.length && openFiles.length > 0 && (
          <div className="drop-indicator drop-indicator--end" />
        )}
      </main>

      <CreateDialog
        visible={showCreate}
        title="New File"
        placeholder="File name…"
        onConfirm={confirmCreate}
        onCancel={() => setShowCreate(false)}
      />
    </div>
  );
}
