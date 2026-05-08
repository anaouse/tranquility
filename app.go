package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

type Config struct {
	DirPath      string              `json:"dirPath"`
	ActivePage   string              `json:"activePage"`
	ActiveNovel  string              `json:"activeNovel"`
	SidebarOpen  bool                `json:"sidebarOpen"`
	NovelLayouts map[string][]string `json:"novelLayouts"`
}

func configPath() (string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	return filepath.Join(filepath.Dir(exe), "config.json"), nil
}

// SaveFullConfig writes the full application state to config.json beside the executable.
func (a *App) SaveFullConfig(cfg Config) error {
	cfgPath, err := configPath()
	if err != nil {
		return err
	}
	if cfg.NovelLayouts == nil {
		cfg.NovelLayouts = make(map[string][]string)
	}
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(cfgPath, data, 0644)
}

// LoadFullConfig reads config.json beside the executable and returns the full
// application state. Returns an empty Config if the file does not exist.
func (a *App) LoadFullConfig() Config {
	cfgPath, err := configPath()
	if err != nil {
		return Config{}
	}
	data, err := os.ReadFile(cfgPath)
	if err != nil {
		return Config{}
	}
	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		return Config{}
	}
	if cfg.NovelLayouts == nil {
		cfg.NovelLayouts = make(map[string][]string)
	}
	return cfg
}

type App struct {
	ctx context.Context
}

func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// ListFiles checks the directory at dirPath exists, then returns a list of all
// .txt files (not directories) as absolute paths, sorted by modification time
// (newest first). Returns an error if not found.
func (a *App) ListFiles(dirPath string) ([]string, error) {
	info, err := os.Stat(dirPath)
	if err != nil {
		return nil, fmt.Errorf("directory does not exist: %s", dirPath)
	}
	if !info.IsDir() {
		return nil, fmt.Errorf("path is not a directory: %s", dirPath)
	}

	entries, err := os.ReadDir(dirPath)
	if err != nil {
		return nil, err
	}

	var files []string
	for _, e := range entries {
		if !e.IsDir() && strings.ToLower(filepath.Ext(e.Name())) == ".txt" {
			files = append(files, filepath.Join(dirPath, e.Name()))
		}
	}

	// Sort by modification time, newest first
	sort.Slice(files, func(i, j int) bool {
		iInfo, errI := os.Stat(files[i])
		jInfo, errJ := os.Stat(files[j])
		if errI != nil || errJ != nil {
			return false
		}
		return iInfo.ModTime().After(jInfo.ModTime())
	})

	return files, nil
}

// CreateFile creates a new .txt file inside dirPath. If 'name' does not end
// with .txt it is appended automatically. Returns an error if dirPath does
// not exist, name is empty/invalid, or the file already exists.
func (a *App) CreateFile(dirPath string, name string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return fmt.Errorf("name cannot be empty")
	}

	// Reject names with path separators or wildcards
	if strings.ContainsAny(name, "/\\:*?\"<>|") {
		return fmt.Errorf("name contains invalid characters: %s", name)
	}

	// Auto-append .txt if not already present
	if !strings.HasSuffix(strings.ToLower(name), ".txt") {
		name = name + ".txt"
	}

	// Parent must exist
	info, err := os.Stat(dirPath)
	if err != nil {
		return fmt.Errorf("directory does not exist: %s", dirPath)
	}
	if !info.IsDir() {
		return fmt.Errorf("path is not a directory: %s", dirPath)
	}

	newPath := filepath.Join(dirPath, name)

	// Check if already exists
	if _, err := os.Stat(newPath); err == nil {
		return fmt.Errorf("a file named \"%s\" already exists", name)
	}

	f, err := os.Create(newPath)
	if err != nil {
		return err
	}
	return f.Close()
}

// ScanDirs checks the directory at dirPath exists, then returns a list of all
// subdirectories (absolute paths) sorted by modification time (newest first).
// Returns an error if the path does not exist.
func (a *App) ScanDirs(dirPath string) ([]string, error) {
	info, err := os.Stat(dirPath)
	if err != nil {
		return nil, fmt.Errorf("directory does not exist: %s", dirPath)
	}
	if !info.IsDir() {
		return nil, fmt.Errorf("path is not a directory: %s", dirPath)
	}

	entries, err := os.ReadDir(dirPath)
	if err != nil {
		return nil, err
	}

	var dirs []string
	for _, e := range entries {
		if e.IsDir() {
			dirs = append(dirs, filepath.Join(dirPath, e.Name()))
		}
	}

	// Sort by modification time, newest first
	sort.Slice(dirs, func(i, j int) bool {
		iInfo, errI := os.Stat(dirs[i])
		jInfo, errJ := os.Stat(dirs[j])
		if errI != nil || errJ != nil {
			return false
		}
		return iInfo.ModTime().After(jInfo.ModTime())
	})

	return dirs, nil
}

// ReadFile reads the entire content of the file at filePath and returns it as a
// string. Only .txt files are allowed.
func (a *App) ReadFile(filePath string) (string, error) {
	if strings.ToLower(filepath.Ext(filePath)) != ".txt" {
		return "", fmt.Errorf("only .txt files can be read")
	}

	info, err := os.Stat(filePath)
	if err != nil {
		return "", fmt.Errorf("file does not exist: %s", filePath)
	}
	if info.IsDir() {
		return "", fmt.Errorf("path is a directory, not a file: %s", filePath)
	}

	data, err := os.ReadFile(filePath)
	if err != nil {
		return "", err
	}
	return string(data), nil
}

// WriteFile writes content to the .txt file at filePath. Only .txt files are allowed.
func (a *App) WriteFile(filePath string, content string) error {
	if strings.ToLower(filepath.Ext(filePath)) != ".txt" {
		return fmt.Errorf("only .txt files can be written")
	}

	info, err := os.Stat(filePath)
	if err != nil {
		return fmt.Errorf("file does not exist: %s", filePath)
	}
	if info.IsDir() {
		return fmt.Errorf("path is a directory, not a file: %s", filePath)
	}

	return os.WriteFile(filePath, []byte(content), 0644)
}

// CreateDir creates a new subdirectory named 'name' inside parentPath.
// Returns an error if parentPath does not exist, name is empty, name
// contains invalid characters, or the directory already exists.
func (a *App) CreateDir(parentPath string, name string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return fmt.Errorf("name cannot be empty")
	}

	// Reject names with path separators or wildcards
	if strings.ContainsAny(name, "/\\:*?\"<>|") {
		return fmt.Errorf("name contains invalid characters: %s", name)
	}

	// Parent must exist
	info, err := os.Stat(parentPath)
	if err != nil {
		return fmt.Errorf("directory does not exist: %s", parentPath)
	}
	if !info.IsDir() {
		return fmt.Errorf("path is not a directory: %s", parentPath)
	}

	newPath := filepath.Join(parentPath, name)

	// Check if already exists
	if _, err := os.Stat(newPath); err == nil {
		return fmt.Errorf("a folder named \"%s\" already exists", name)
	}

	return os.Mkdir(newPath, 0755)
}
