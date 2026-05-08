import { useState, useEffect } from "react";
import "./CreateDialog.css";

interface Props {
  visible: boolean;
  title: string;
  placeholder: string;
  onConfirm: (name: string) => Promise<void>;
  onCancel: () => void;
}

export default function CreateDialog({
  visible,
  title,
  placeholder,
  onConfirm,
  onCancel,
}: Props) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (visible) {
      setName("");
      setError("");
    }
  }, [visible]);

  if (!visible) return null;

  async function handleConfirm() {
    setError("");
    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }
    try {
      await onConfirm(name.trim());
    } catch (e: any) {
      setError(e?.message ?? String(e));
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleConfirm();
    if (e.key === "Escape") onCancel();
  }

  return (
    <div className="cd-overlay" onClick={onCancel}>
      <div className="cd-dialog" onClick={(e) => e.stopPropagation()}>
        <h3 className="cd-title">{title}</h3>
        <input
          className="cd-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={placeholder}
          autoFocus
          onKeyDown={handleKeyDown}
        />
        {error && <div className="cd-error">{error}</div>}
        <div className="cd-actions">
          <button className="cd-btn cd-btn-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button className="cd-btn cd-btn-confirm" onClick={handleConfirm}>
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
