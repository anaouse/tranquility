package main

import (
	"context"
	"os"
	"path/filepath"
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

// ScanDirs checks the directory at dirPath, creates it if it doesn't exist,
// and returns a list of all subdirectories (absolute paths).
func (a *App) ScanDirs(dirPath string) ([]string, error) {
	if err := os.MkdirAll(dirPath, 0755); err != nil {
		return nil, err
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
	return dirs, nil
}
