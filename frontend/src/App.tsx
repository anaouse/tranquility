import { useState, useEffect, useRef, useCallback } from "react";
import {
  ListNovels,
  GetNovel,
  SaveNovel,
  DeleteNovel,
} from "../wailsjs/go/main/App";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Chapter {
  id: string;
  title: string;
  content: string;
  wordCount: number;
  updatedAt: string;
}

interface Novel {
  id: string;
  title: string;
  author: string;
  chapters: Chapter[];
  createdAt: string;
  updatedAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const uid = () => Math.random().toString(36).slice(2);
const countWords = (s: string) =>
  s.trim() === "" ? 0 : s.trim().split(/\s+/).length;

const emptyNovel = (): Novel => ({
  id: "",
  title: "Untitled Novel",
  author: "",
  chapters: [
    { id: uid(), title: "Chapter 1", content: "", wordCount: 0, updatedAt: "" },
  ],
  createdAt: "",
  updatedAt: "",
});

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [novel, setNovel] = useState<Novel | null>(null);
  const [activeChId, setActiveChId] = useState<string>("");
  const [saved, setSaved] = useState(true);
  const [view, setView] = useState<"shelf" | "editor">("shelf");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load novel list on mount
  useEffect(() => {
    ListNovels().then((list) => setNovels(list ?? []));
  }, []);

  // Auto-save
  const scheduleSave = useCallback((n: Novel) => {
    setSaved(false);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await SaveNovel(n as any);
      setSaved(true);
      ListNovels().then((list) => setNovels(list ?? []));
    }, 1200);
  }, []);

  // Active chapter
  const activeChapter = novel?.chapters.find((c) => c.id === activeChId);
  const totalWords = novel?.chapters.reduce((s, c) => s + c.wordCount, 0) ?? 0;

  // ── Actions ─────────────────────────────────────────────────────────────────

  function openNovel(n: Novel) {
    setNovel(n);
    setActiveChId(n.chapters[0]?.id ?? "");
    setView("editor");
  }

  function newNovel() {
    const n = emptyNovel();
    setNovel(n);
    setActiveChId(n.chapters[0].id);
    setView("editor");
    scheduleSave(n);
  }

  async function deleteNovel(id: string) {
    if (!confirm("Delete this novel? This cannot be undone.")) return;
    await DeleteNovel(id);
    ListNovels().then((list) => setNovels(list ?? []));
  }

  function updateTitle(title: string) {
    if (!novel) return;
    const updated = { ...novel, title };
    setNovel(updated);
    scheduleSave(updated);
  }

  function updateAuthor(author: string) {
    if (!novel) return;
    const updated = { ...novel, author };
    setNovel(updated);
    scheduleSave(updated);
  }

  function addChapter() {
    if (!novel) return;
    const ch: Chapter = {
      id: uid(),
      title: `Chapter ${novel.chapters.length + 1}`,
      content: "",
      wordCount: 0,
      updatedAt: "",
    };
    const updated = { ...novel, chapters: [...novel.chapters, ch] };
    setNovel(updated);
    setActiveChId(ch.id);
    scheduleSave(updated);
  }

  function updateChapterTitle(id: string, title: string) {
    if (!novel) return;
    const chapters = novel.chapters.map((c) =>
      c.id === id ? { ...c, title } : c,
    );
    const updated = { ...novel, chapters };
    setNovel(updated);
    scheduleSave(updated);
  }

  function updateContent(content: string) {
    if (!novel) return;
    const chapters = novel.chapters.map((c) =>
      c.id === activeChId
        ? { ...c, content, wordCount: countWords(content) }
        : c,
    );
    const updated = { ...novel, chapters };
    setNovel(updated);
    scheduleSave(updated);
  }

  function deleteChapter(id: string) {
    if (!novel || novel.chapters.length === 1) return;
    const chapters = novel.chapters.filter((c) => c.id !== id);
    const updated = { ...novel, chapters };
    setNovel(updated);
    if (activeChId === id) setActiveChId(chapters[0].id);
    scheduleSave(updated);
  }

  // ── Shelf ────────────────────────────────────────────────────────────────────

  if (view === "shelf") {
    return (
      <div style={S.root}>
        <style>{GLOBAL_CSS}</style>
        <div style={S.shelfHeader}>
          <span style={S.appTitle}>✍️ NovelWriter</span>
          <button style={S.btnPrimary} onClick={newNovel}>
            + New Novel
          </button>
        </div>
        <div style={S.shelfGrid}>
          {novels.length === 0 && (
            <div style={S.empty}>
              No novels yet.
              <br />
              <span style={{ opacity: 0.5, fontSize: 14 }}>
                Click "+ New Novel" to start your story.
              </span>
            </div>
          )}
          {novels.map((n) => {
            const words =
              n.chapters?.reduce((s, c) => s + (c.wordCount ?? 0), 0) ?? 0;
            return (
              <div
                key={n.id}
                style={S.card}
                onClick={() => openNovel(n)}
                className="card"
              >
                <div style={S.cardTitle}>{n.title || "Untitled"}</div>
                {n.author && <div style={S.cardMeta}>by {n.author}</div>}
                <div style={S.cardMeta}>
                  {n.chapters?.length ?? 0} chapters · {words.toLocaleString()}{" "}
                  words
                </div>
                <button
                  style={S.btnDanger}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNovel(n.id);
                  }}
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Editor ───────────────────────────────────────────────────────────────────

  return (
    <div style={S.root}>
      <style>{GLOBAL_CSS}</style>

      {/* Top bar */}
      <div style={S.topbar}>
        <button style={S.btnGhost} onClick={() => setView("shelf")}>
          ← Shelf
        </button>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minWidth: 0,
          }}
        >
          <input
            style={S.titleInput}
            value={novel?.title ?? ""}
            onChange={(e) => updateTitle(e.target.value)}
            placeholder="Novel title"
          />
          <input
            style={S.authorInput}
            value={novel?.author ?? ""}
            onChange={(e) => updateAuthor(e.target.value)}
            placeholder="Author name"
          />
        </div>
        <span style={S.statusPill}>{saved ? "✓ Saved" : "Saving…"}</span>
        <span style={S.wordCount}>{totalWords.toLocaleString()} words</span>
        <button style={S.btnGhost} onClick={() => setSidebarOpen((o) => !o)}>
          {sidebarOpen ? "◀" : "▶"}
        </button>
      </div>

      <div style={S.editorLayout}>
        {/* Sidebar */}
        {sidebarOpen && (
          <div style={S.sidebar}>
            <div style={S.sidebarHead}>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: 12,
                  opacity: 0.6,
                  letterSpacing: 1,
                }}
              >
                CHAPTERS
              </span>
              <button style={S.btnSmall} onClick={addChapter}>
                +
              </button>
            </div>
            {novel?.chapters.map((ch, i) => (
              <div
                key={ch.id}
                style={{
                  ...S.chapterRow,
                  ...(ch.id === activeChId ? S.chapterRowActive : {}),
                }}
                onClick={() => setActiveChId(ch.id)}
                className="ch-row"
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <input
                    style={S.chTitleInput}
                    value={ch.title}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => updateChapterTitle(ch.id, e.target.value)}
                    placeholder={`Chapter ${i + 1}`}
                  />
                  <div style={S.chMeta}>
                    {ch.wordCount.toLocaleString()} words
                  </div>
                </div>
                {novel.chapters.length > 1 && (
                  <button
                    style={S.btnTiny}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteChapter(ch.id);
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Writing area */}
        <div style={S.writeArea}>
          {activeChapter && (
            <>
              <div style={S.chapterHeading}>{activeChapter.title}</div>
              <textarea
                key={activeChapter.id}
                style={S.textarea}
                value={activeChapter.content}
                onChange={(e) => updateContent(e.target.value)}
                placeholder="Start writing your story here…"
                autoFocus
                spellCheck
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const FONT = `'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif`;
const MONO = `'JetBrains Mono', 'Fira Code', monospace`;

const COLORS = {
  bg: "#0f0e0d",
  surface: "#1a1816",
  border: "#2e2b28",
  accent: "#c9a96e",
  accentDim: "#7a5c30",
  text: "#e8e0d4",
  muted: "#6b6560",
  danger: "#8b3a3a",
};

const GLOBAL_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${COLORS.bg}; color: ${COLORS.text}; font-family: ${FONT}; }
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: ${COLORS.bg}; }
  ::-webkit-scrollbar-thumb { background: ${COLORS.border}; border-radius: 3px; }
  .card:hover { border-color: ${COLORS.accent} !important; transform: translateY(-2px); transition: all 0.18s ease; }
  .ch-row:hover { background: #242118 !important; }
`;

const S: Record<string, React.CSSProperties> = {
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    background: COLORS.bg,
    color: COLORS.text,
    fontFamily: FONT,
    overflow: "hidden",
  },

  // ── Shelf
  shelfHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "24px 32px 16px",
    borderBottom: `1px solid ${COLORS.border}`,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: 700,
    letterSpacing: 1,
    color: COLORS.accent,
  },
  shelfGrid: {
    display: "flex",
    flexWrap: "wrap",
    gap: 20,
    padding: 32,
    overflowY: "auto",
    flex: 1,
  },
  card: {
    background: COLORS.surface,
    border: `1px solid ${COLORS.border}`,
    borderRadius: 10,
    padding: "20px 24px",
    width: 220,
    cursor: "pointer",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  cardTitle: { fontSize: 18, fontWeight: 700, color: COLORS.text },
  cardMeta: { fontSize: 13, color: COLORS.muted },
  empty: {
    color: COLORS.muted,
    fontSize: 16,
    lineHeight: 2,
    margin: "auto",
    textAlign: "center",
  },

  // ── Editor top bar
  topbar: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "10px 16px",
    borderBottom: `1px solid ${COLORS.border}`,
    background: COLORS.surface,
    flexShrink: 0,
  },
  titleInput: {
    background: "transparent",
    border: "none",
    outline: "none",
    color: COLORS.text,
    fontSize: 18,
    fontFamily: FONT,
    fontWeight: 700,
    width: "100%",
  },
  authorInput: {
    background: "transparent",
    border: "none",
    outline: "none",
    color: COLORS.muted,
    fontSize: 13,
    fontFamily: FONT,
    width: "100%",
  },
  statusPill: {
    fontSize: 12,
    color: COLORS.accent,
    whiteSpace: "nowrap",
    opacity: 0.8,
  },
  wordCount: {
    fontSize: 12,
    color: COLORS.muted,
    whiteSpace: "nowrap",
    fontFamily: MONO,
  },

  // ── Editor layout
  editorLayout: {
    display: "flex",
    flex: 1,
    overflow: "hidden",
  },

  // ── Sidebar
  sidebar: {
    width: 220,
    background: COLORS.surface,
    borderRight: `1px solid ${COLORS.border}`,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    flexShrink: 0,
  },
  sidebarHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 14px 8px",
    borderBottom: `1px solid ${COLORS.border}`,
  },
  chapterRow: {
    display: "flex",
    alignItems: "center",
    padding: "10px 14px",
    cursor: "pointer",
    borderBottom: `1px solid ${COLORS.border}`,
    gap: 6,
  },
  chapterRowActive: {
    background: "#201e1a",
    borderLeft: `3px solid ${COLORS.accent}`,
    paddingLeft: 11,
  },
  chTitleInput: {
    background: "transparent",
    border: "none",
    outline: "none",
    color: COLORS.text,
    fontSize: 14,
    fontFamily: FONT,
    width: "100%",
    cursor: "pointer",
  },
  chMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2, fontFamily: MONO },

  // ── Writing area
  writeArea: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    padding: "40px 0",
  },
  chapterHeading: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: 700,
    color: COLORS.accent,
    marginBottom: 24,
    letterSpacing: 1,
    opacity: 0.9,
    flexShrink: 0,
  },
  textarea: {
    flex: 1,
    background: "transparent",
    border: "none",
    outline: "none",
    resize: "none",
    color: COLORS.text,
    fontFamily: FONT,
    fontSize: 18,
    lineHeight: 1.9,
    padding: "0 15%",
    overflowY: "auto",
  },

  // ── Buttons
  btnPrimary: {
    background: COLORS.accent,
    color: "#0f0e0d",
    border: "none",
    borderRadius: 6,
    padding: "8px 18px",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    fontFamily: FONT,
  },
  btnGhost: {
    background: "transparent",
    color: COLORS.muted,
    border: `1px solid ${COLORS.border}`,
    borderRadius: 6,
    padding: "6px 12px",
    fontSize: 13,
    cursor: "pointer",
    fontFamily: FONT,
    whiteSpace: "nowrap",
  },
  btnSmall: {
    background: COLORS.accentDim,
    color: COLORS.accent,
    border: "none",
    borderRadius: 4,
    width: 24,
    height: 24,
    fontSize: 16,
    cursor: "pointer",
    lineHeight: "24px",
    textAlign: "center",
    padding: 0,
  },
  btnTiny: {
    background: "transparent",
    color: COLORS.muted,
    border: "none",
    fontSize: 11,
    cursor: "pointer",
    padding: "2px 4px",
    borderRadius: 3,
    flexShrink: 0,
  },
  btnDanger: {
    marginTop: 10,
    background: "transparent",
    color: COLORS.danger,
    border: `1px solid ${COLORS.danger}`,
    borderRadius: 5,
    padding: "4px 10px",
    fontSize: 12,
    cursor: "pointer",
    alignSelf: "flex-start",
    fontFamily: FONT,
  },
};
