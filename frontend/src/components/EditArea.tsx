import { useState, useEffect, useRef, useCallback } from "react";
import { WriteFile } from "../../wailsjs/go/main/App";
import PopupDialog from "./PopupDialog";
import "./EditArea.css";

interface Props {
  filePath: string | null;
  content: string;
  onClose: () => void;
}

const DEBOUNCE_MS = 2000;

export default function EditArea({ filePath, content, onClose }: Props) {
  const [text, setText] = useState(content);
  const [showError, setShowError] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentFilePathRef = useRef<string | null>(null);

  // Sync text when a new file is opened
  useEffect(() => {
    setText(content);
    setShowError(false);
    setErrorMsg("");
    currentFilePathRef.current = filePath;
  }, [filePath, content]);

  // const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const wordCount = (() => {
    const t = text.trim();
    if (!t) return 0;
    if (typeof Intl?.Segmenter === "undefined") {
      // Fallback for environments without Intl.Segmenter
      return t.split(/\s+/).length;
    }
    const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
    let count = 0;
    for (const seg of segmenter.segment(t)) {
      if (seg.isWordLike) count++;
    }
    return count;
  })();

  const writeBack = useCallback(async (fp: string, t: string) => {
    try {
      await WriteFile(fp, t);
    } catch (e: any) {
      setErrorMsg(e?.message ?? String(e));
      setShowError(true);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    const fp = currentFilePathRef.current;
    if (fp) {
      timerRef.current = setTimeout(() => {
        writeBack(fp, newText);
      }, DEBOUNCE_MS);
    }
  };

  const handleClose = async () => {
    const fp = currentFilePathRef.current;
    if (fp) {
      // Cancel any pending debounced save
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setSaving(true);
      try {
        await WriteFile(fp, text);
      } catch (e: any) {
        setErrorMsg(e?.message ?? String(e));
        setShowError(true);
        setSaving(false);
        return;
      }
      setSaving(false);
    }
    onClose();
  };

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!filePath) {
    return (
      <div className="edit-area">
        <div className="edit-placeholder">
          Select a file from the sidebar to start editing.
        </div>
      </div>
    );
  }

  return (
    <div className="edit-area">
      <div className="edit-panel">
        <span className="edit-word-count">
          {wordCount} {wordCount === 1 ? "word" : "words"}
        </span>
        <button
          className="edit-close-btn"
          onClick={handleClose}
          disabled={saving}
          title="Save & close"
        >
          {saving ? "…" : "✕"}
        </button>
      </div>
      <textarea
        className="edit-textarea"
        value={text}
        onChange={handleChange}
        placeholder="Start writing…"
        spellCheck
      />

      <PopupDialog
        visible={showError}
        title="Save Error"
        message={errorMsg}
        onClose={() => setShowError(false)}
      />
    </div>
  );
}
