import { ScanDirs } from "../../wailsjs/go/main/App";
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
  // Extract the last segment of a path (the "book name")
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
    </div>
  );
}
