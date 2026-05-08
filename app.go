package main

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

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
// files (not directories) as absolute paths. Returns an error if not found.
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
		if !e.IsDir() {
			files = append(files, filepath.Join(dirPath, e.Name()))
		}
	}
	return files, nil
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
