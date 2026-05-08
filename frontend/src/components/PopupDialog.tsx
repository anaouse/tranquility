import "./PopupDialog.css";

interface Props {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
}

export default function PopupDialog({ visible, title, message, onClose }: Props) {
  if (!visible) return null;

  return (
    <div className="popup-overlay" onClick={onClose}>
      <div className="popup-dialog" onClick={(e) => e.stopPropagation()}>
        <h3 className="popup-title">{title}</h3>
        <p className="popup-message">{message}</p>
        <div className="popup-actions">
          <button className="popup-btn" onClick={onClose}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
