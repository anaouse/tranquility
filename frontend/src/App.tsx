import { useState, useEffect, useRef } from "react";
import { LoadFullConfig, SaveFullConfig, ScanDirs } from "../wailsjs/go/main/App";
import HomePage from "./pages/HomePage";
import FilePage from "./pages/FilePage";

// Matches Go Config struct — keep keys lowercase for JSON
interface AppConfig {
  dirPath: string;
  activePage: string;
  activeNovel: string;
  sidebarOpen: boolean;
  novelLayouts: Record<string, string[]>;
}

export default function App() {
  // Page routing
  const [page, setPage] = useState<
    { name: "home" } | { name: "file"; dirPath: string }
  >({ name: "home" });

  // HomePage state — lifted so it survives navigation
  const [dirPath, setDirPath] = useState("");
  const [dirs, setDirs] = useState<string[]>([]);
  const [error, setError] = useState("");

  // Persisted UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [novelLayouts, setNovelLayouts] = useState<Record<string, string[]>>({});
  const [initialOpenFiles, setInitialOpenFiles] = useState<string[]>([]);

  const loaded = useRef(false);

  // ── Startup: load config and restore previous session ────────────────────
  useEffect(() => {
    (async () => {
      try {
        const cfg: AppConfig = await LoadFullConfig();
        if (!cfg?.dirPath) {
          loaded.current = true;
          return;
        }

        setDirPath(cfg.dirPath);
        setSidebarOpen(cfg.sidebarOpen !== false);

        const layouts = cfg.novelLayouts ?? {};
        setNovelLayouts(layouts);

        // Always scan dirs so the bookshelf is populated
        try {
          const results = await ScanDirs(cfg.dirPath);
          setDirs(results ?? []);
        } catch {
          /* path may be stale — user can re-enter */
        }

        // Restore page: if the user was inside a novel, reopen it
        if (cfg.activePage === "file" && cfg.activeNovel) {
          setInitialOpenFiles(layouts[cfg.activeNovel] ?? []);
          setPage({ name: "file", dirPath: cfg.activeNovel });
        }
      } catch {
        /* no config or corrupted — start fresh */
      }
      loaded.current = true;
    })();
  }, []);

  // ── Persist helper ───────────────────────────────────────────────────────
  function saveCfg(overrides: Partial<AppConfig> = {}) {
    const currentPage = page.name === "file" ? page.dirPath : "";
    const cfg: AppConfig = {
      dirPath,
      activePage: page.name,
      activeNovel: currentPage,
      sidebarOpen,
      novelLayouts,
      ...overrides,
    };
    SaveFullConfig(cfg).catch(() => {});
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  function goToNovel(novelPath: string) {
    const layout = novelLayouts[novelPath] ?? [];
    setInitialOpenFiles(layout);
    saveCfg({ activePage: "file", activeNovel: novelPath });
    setPage({ name: "file", dirPath: novelPath });
  }

  function goHome() {
    saveCfg({ activePage: "home", activeNovel: "" });
    setPage({ name: "home" });
  }

  // ── Callbacks from children ──────────────────────────────────────────────
  function onPathScanned(path: string) {
    saveCfg({ dirPath: path, activePage: "home", activeNovel: "" });
  }

  function onSidebarToggle(open: boolean) {
    setSidebarOpen(open);
    saveCfg({ sidebarOpen: open });
  }

  function onLayoutChange(novelPath: string, files: string[]) {
    setNovelLayouts((prev) => {
      const next = { ...prev, [novelPath]: files };
      saveCfg({ novelLayouts: next });
      return next;
    });
  }

  // ── Render ───────────────────────────────────────────────────────────────
  if (page.name === "file") {
    return (
      <FilePage
        dirPath={page.dirPath}
        onBack={goHome}
        sidebarOpen={sidebarOpen}
        initialOpenFiles={initialOpenFiles}
        onSidebarToggle={onSidebarToggle}
        onLayoutChange={(files) => onLayoutChange(page.dirPath, files)}
      />
    );
  }

  return (
    <HomePage
      dirPath={dirPath}
      dirs={dirs}
      error={error}
      onDirPathChange={setDirPath}
      onDirsChange={setDirs}
      onErrorChange={setError}
      onDirClick={goToNovel}
      onPathScanned={onPathScanned}
    />
  );
}
