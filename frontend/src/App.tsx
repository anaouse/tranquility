import { useState, useCallback } from "react";
import HomePage from "./pages/HomePage";
import FilePage from "./pages/FilePage";

export default function App() {
  // Page routing
  const [page, setPage] = useState<{ name: "home" } | { name: "file"; dirPath: string }>({
    name: "home",
  });

  // HomePage state — lifted so it survives navigation
  const [dirPath, setDirPath] = useState("");
  const [dirs, setDirs] = useState<string[]>([]);
  const [error, setError] = useState("");

  const handleDirClick = useCallback((path: string) => {
    setPage({ name: "file", dirPath: path });
  }, []);

  const handleBack = useCallback(() => {
    setPage({ name: "home" });
  }, []);

  if (page.name === "file") {
    return (
      <FilePage
        dirPath={page.dirPath}
        onBack={handleBack}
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
      onDirClick={handleDirClick}
    />
  );
}
