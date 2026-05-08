import { useState, useEffect, useRef, useCallback } from "react";
import { WriteFile } from "../../wailsjs/go/main/App";
import PopupDialog from "./PopupDialog";
import "./EditArea.css";

interface Props {
  filePath: string | null;
  content: string;
}

const DEBOUNCE_MS = 2000;

export default function EditArea({ filePath, content }: Props) {
  const [text, setText] = useState(content);
  const [showError, setShowError] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentFilePathRef = useRef<string | null>(null);

  // Sync text when a new file is opened
  useEffect(() => {
    setText(content);
    setShowError(false);
    setErrorMsg("");
    currentFilePathRef.current = filePath;
  }, [filePath, content]);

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
