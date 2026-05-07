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
      <div className="home-row">
        <input
          className="home-input"
          value={dirPath}
          onChange={(e) => onDirPathChange(e.target.value)}
          placeholder="Enter directory path…"
          onKeyDown={(e) => e.key === "Enter" && handleScan()}
        />
        <button className="home-btn" onClick={handleScan}>
          Scan
        </button>
      </div>

      {error && <div className="home-error">{error}</div>}

      {dirs.length > 0 && (
        <ul className="home-list">
          {dirs.map((d) => (
            <li key={d} className="home-item" onClick={() => onDirClick(d)}>
              {d}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
