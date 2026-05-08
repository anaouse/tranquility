import {
  useState,
  useEffect,
  useRef,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import { WriteFile } from "../../wailsjs/go/main/App";
import PopupDialog from "./PopupDialog";
import "./EditArea.css";

interface Props {
  filePath: string | null;
  content: string;
  onClose: () => void;
  onFocus?: () => void;
}

export interface EditAreaHandle {
  focusAtCursor: () => void;
}

const DEBOUNCE_MS = 2000;

function basename(p: string): string {
  const clean = p.replace(/[/\\]+$/, "");
  const i = Math.max(clean.lastIndexOf("/"), clean.lastIndexOf("\\"));
  return i === -1 ? clean : clean.slice(i + 1);
}

const EditArea = forwardRef<EditAreaHandle, Props>(function EditArea(
  { filePath, content, onClose, onFocus },
  ref,
) {
  const [text, setText] = useState(content);
  const [showError, setShowError] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentFilePathRef = useRef<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const cursorPosRef = useRef<number | null>(null);

  // Expose focus-with-cursor-restore to parent
  useImperativeHandle(ref, () => ({
    focusAtCursor() {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      const pos = cursorPosRef.current;
      if (pos !== null) {
        ta.setSelectionRange(pos, pos);
      } else {
        const len = ta.value.length;
        ta.setSelectionRange(len, len);
      }
    },
  }));

  // Sync text when a new file is opened
  useEffect(() => {
    setText(content);
    setShowError(false);
    setErrorMsg("");
    currentFilePathRef.current = filePath;
    cursorPosRef.current = null;
  }, [filePath, content]);

  const wordCount = (() => {
    const t = text.trim();
    if (!t) return 0;
    if (typeof Intl?.Segmenter === "undefined") {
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

  // Set text and schedule a debounced save
  const setTextAndSave = useCallback(
    (newText: string) => {
      setText(newText);
      const fp = currentFilePathRef.current;
      if (fp) {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          writeBack(fp, newText);
        }, DEBOUNCE_MS);
      }
    },
    [writeBack],
  );

  // Track cursor position after user interaction
  const trackCursor = useCallback(() => {
    const ta = textareaRef.current;
    if (ta) cursorPosRef.current = ta.selectionStart;
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTextAndSave(e.target.value);
  };

  // Tab → 8 spaces
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newText = text.slice(0, start) + "        " + text.slice(end);
      const newPos = start + 8;
      cursorPosRef.current = newPos;
      setTextAndSave(newText);
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(newPos, newPos);
      });
    }
  };

  const handleClose = async () => {
    const fp = currentFilePathRef.current;
    if (fp) {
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
        <span className="edit-panel-left">
          <span className="edit-filename">{basename(filePath)}</span>
          <span className="edit-word-count">
            {wordCount} {wordCount === 1 ? "word" : "words"}
          </span>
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
        ref={textareaRef}
        className="edit-textarea"
        value={text}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onMouseUp={trackCursor}
        onKeyUp={trackCursor}
        onFocus={onFocus}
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
});

export default EditArea;
