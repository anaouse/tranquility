import { useState } from "react";
import { ScanDirs, CreateDir } from "../../wailsjs/go/main/App";
import CreateDialog from "../components/CreateDialog";
import "../styles/home.css";

interface Props {
  dirPath: string;
  dirs: string[];
  error: string;
  onDirPathChange: (v: string) => void;
  onDirsChange: (v: string[]) => void;
  onErrorChange: (v: string) => void;
  onDirClick: (dirPath: string) => void;
  onPathScanned: (path: string) => void;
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
  onPathScanned,
}: Props) {
  const [showCreate, setShowCreate] = useState(false);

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
      // Persist the valid path
      onPathScanned(dirPath.trim());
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
    setShowCreate(true);
  }

  async function confirmCreate(name: string) {
    await CreateDir(dirPath.trim(), name);
    setShowCreate(false);
    // Refresh the shelf
    onErrorChange("");
    const results = await ScanDirs(dirPath.trim());
    onDirsChange(results);
  }

  function cancelCreate() {
    setShowCreate(false);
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

      <CreateDialog
        visible={showCreate}
        title="New Novel"
        placeholder="Novel name…"
        onConfirm={confirmCreate}
        onCancel={cancelCreate}
      />
    </div>
  );
}
