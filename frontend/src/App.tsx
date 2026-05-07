import { useState } from "react";
import { ScanDirs } from "../wailsjs/go/main/App";

export default function App() {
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
    } catch (e: any) {
      setError(e?.message ?? String(e));
    }
  }

  return (
    <div style={S.root}>
      <div style={S.row}>
        <input
          style={S.input}
          value={dirPath}
          onChange={(e) => setDirPath(e.target.value)}
          placeholder="Enter directory path…"
          onKeyDown={(e) => e.key === "Enter" && handleScan()}
        />
        <button style={S.btn} onClick={handleScan}>
          Scan
        </button>
      </div>

      {error && <div style={S.error}>{error}</div>}

      {dirs.length > 0 && (
        <ul style={S.list}>
          {dirs.map((d) => (
            <li key={d} style={S.item}>
              {d}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const S: Record<string, React.CSSProperties> = {
  root: {
    padding: 24,
    fontFamily: "system-ui, sans-serif",
    maxWidth: 640,
    margin: "0 auto",
  },
  row: {
    display: "flex",
    gap: 8,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    padding: "8px 12px",
    fontSize: 14,
    border: "1px solid #ccc",
    borderRadius: 6,
    outline: "none",
  },
  btn: {
    padding: "8px 20px",
    fontSize: 14,
    border: "none",
    borderRadius: 6,
    background: "#2563eb",
    color: "#fff",
    cursor: "pointer",
  },
  error: {
    color: "#dc2626",
    fontSize: 13,
    marginBottom: 12,
  },
  list: {
    listStyle: "none",
    padding: 0,
    margin: 0,
  },
  item: {
    padding: "6px 12px",
    fontSize: 14,
    borderBottom: "1px solid #eee",
    wordBreak: "break-all",
  },
};
