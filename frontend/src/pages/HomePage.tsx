import { useState } from "react";
import { ScanDirs, CreateDir } from "../../wailsjs/go/main/App";
import "../styles/home.css";

interface Props {
  dirPath: string;
  dirs: string[];
  error: string;
  onDirPathChange: (v: string) => void;
  onDirsChange: (v: string[]) => void;
  onErrorChange: (v: string) => void;
  onDirClick: (dirPath: string) => void;
}

function basename(p: string): string {
  const cleaned = p.replace(/[/\\]+$/, "");
  const i = Math.max(cleaned.lastIndexOf("/"), cleaned.lastIndexOf("\\"));
  return i === -1 ? cleaned : cleaned.slice(i + 1);
}

export default function HomePage({
  dirPath,
  dirs,
  error,
  onDirPathChange,
  onDirsChange,
  onErrorChange,
  onDirClick,
}: Props) {
  const [showCreate, setShowCreate] = useState(false);
  const [novelName, setNovelName] = useState("");
  const [createError, setCreateError] = useState("");

  async function handleScan() {
    onErrorChange("");
    onDirsChange([]);
    if (!dirPath.trim()) {
      onErrorChange("Please enter a directory path.");
      return;
    }
    try {
      const results = await ScanDirs(dirPath.trim());
      onDirsChange(results);
      if (results.length === 0) {
        onErrorChange("Directory exists but contains no subdirectories.");
      }
    } catch (e: any) {
      const msg = e?.message ?? String(e);
      if (msg.includes("does not exist")) {
        onErrorChange(`Directory "${dirPath.trim()}" does not exist.`);
      } else {
        onErrorChange(msg);
      }
    }
  }

  async function handleCreate() {
    if (!dirPath.trim()) {
      onErrorChange("Please enter a path first.");
      return;
    }
    setNovelName("");
    setCreateError("");
    setShowCreate(true);
  }

  async function confirmCreate() {
    setCreateError("");
    if (!novelName.trim()) {
      setCreateError("Name cannot be empty.");
      return;
    }
    try {
      await CreateDir(dirPath.trim(), novelName.trim());
      setShowCreate(false);
      setNovelName("");
      // Refresh the shelf
      onErrorChange("");
      const results = await ScanDirs(dirPath.trim());
      onDirsChange(results);
    } catch (e: any) {
      setCreateError(e?.message ?? String(e));
    }
  }

  function cancelCreate() {
    setShowCreate(false);
    setNovelName("");
    setCreateError("");
  }

  return (
    <div className="home-root">
      <div className="home-scan-area">
        <input
          className="home-input"
          value={dirPath}
          onChange={(e) => onDirPathChange(e.target.value)}
          placeholder="Bookshelf path…"
          onKeyDown={(e) => e.key === "Enter" && handleScan()}
        />
        <button className="home-btn" onClick={handleScan}>
          Open
        </button>
        <button className="home-btn home-btn-create" onClick={handleCreate}>
          Create
        </button>
      </div>

      {error && <div className="home-error">{error}</div>}

      {dirs.length > 0 && (
        <div className="home-shelf">
          {dirs.map((d, i) => (
            <div
              key={d}
              className={"home-book home-book-" + ((i % 5) + 1)}
              onClick={() => onDirClick(d)}
              title={d}
            >
              <span className="home-book-title">{basename(d)}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Create Dialog ──────────────────────── */}
      {showCreate && (
        <div className="home-overlay" onClick={cancelCreate}>
          <div className="home-dialog" onClick={(e) => e.stopPropagation()}>
            <h3 className="home-dialog-title">New Novel</h3>
            <input
              className="home-dialog-input"
              value={novelName}
              onChange={(e) => setNovelName(e.target.value)}
              placeholder="Novel name…"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") confirmCreate();
                if (e.key === "Escape") cancelCreate();
              }}
            />
            {createError && <div className="home-dialog-error">{createError}</div>}
            <div className="home-dialog-actions">
              <button className="home-dialog-btn home-dialog-btn-cancel" onClick={cancelCreate}>
                Cancel
              </button>
              <button className="home-dialog-btn home-dialog-btn-confirm" onClick={confirmCreate}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
