import { useState, useEffect } from "react";
import { ListFiles } from "../../wailsjs/go/main/App";
import "../styles/file.css";

interface Props {
  dirPath: string;
  onBack: () => void;
}

export default function FilePage({ dirPath, onBack }: Props) {
  const [files, setFiles] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [empty, setEmpty] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
  }, [dirPath]);

  // Always show header + back button regardless of state
  return (
    <div className="file-root">
      <div className="file-header">
        <button className="file-back-btn" onClick={onBack}>
          ← Back
        </button>
        <div className="file-path">{dirPath}</div>
      </div>

      {loading && <div className="file-loading">Loading…</div>}

      {error && <div className="file-error">{error}</div>}

      {empty && !loading && !error && (
        <div className="file-empty">This directory contains no files.</div>
      )}

      {files.length > 0 && (
        <ul className="file-list">
          {files.map((f) => (
            <li key={f} className="file-item">
              {f}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
