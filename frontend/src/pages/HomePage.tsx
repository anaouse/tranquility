import { useState } from "react";
import { ScanDirs } from "../../wailsjs/go/main/App";
import "../styles/home.css";

export default function HomePage() {
  const [dirPath, setDirPath] = useState("");
  const [dirs, setDirs] = useState<string[]>([]);
  const [error, setError] = useState("");

  async function handleScan() {
    setError("");
    setDirs([]);
    if (!dirPath.trim()) {
      setError("Please enter a directory path.");
      return;
    }
    try {
      const results = await ScanDirs(dirPath.trim());
      setDirs(results);
      if (results.length === 0) {
        setError("Directory exists but contains no subdirectories.");
      }
    } catch (e: any) {
      const msg = e?.message ?? String(e);
      if (msg.includes("does not exist")) {
        setError(`Directory "${dirPath.trim()}" does not exist.`);
      } else {
        setError(msg);
      }
    }
  }

  return (
    <div className="home-root">
      <div className="home-row">
        <input
          className="home-input"
          value={dirPath}
          onChange={(e) => setDirPath(e.target.value)}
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
            <li key={d} className="home-item">
              {d}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
