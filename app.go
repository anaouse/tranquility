package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"time"
)

type Chapter struct {
	ID        string `json:"id"`
	Title     string `json:"title"`
	Content   string `json:"content"`
	WordCount int    `json:"wordCount"`
	UpdatedAt string `json:"updatedAt"`
}

type Novel struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Author    string    `json:"author"`
	Chapters  []Chapter `json:"chapters"`
	CreatedAt string    `json:"createdAt"`
	UpdatedAt string    `json:"updatedAt"`
}

type App struct {
	ctx     context.Context
	dataDir string
}

func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx

	home, _ := os.UserHomeDir()
	a.dataDir = filepath.Join(home, ".novelwriter")
	os.MkdirAll(a.dataDir, 0755)
}

func (a *App) novelPath(id string) string {
	return filepath.Join(a.dataDir, id+".json")
}

func (a *App) ListNovels() ([]Novel, error) {
	entries, err := os.ReadDir(a.dataDir)
	if err != nil {
		return []Novel{}, nil
	}

	var novels []Novel
	for _, e := range entries {
		if filepath.Ext(e.Name()) != ".json" {
			continue
		}
		data, err := os.ReadFile(filepath.Join(a.dataDir, e.Name()))
		if err != nil {
			continue
		}
		var novel Novel
		if err := json.Unmarshal(data, &novel); err == nil {
			novels = append(novels, novel)
		}
	}
	return novels, nil
}

func (a *App) GetNovel(id string) (Novel, error) {
	data, err := os.ReadFile(a.novelPath(id))
	if err != nil {
		return Novel{}, fmt.Errorf("novel not found")
	}
	var novel Novel
	err = json.Unmarshal(data, &novel)
	return novel, err
}

func (a *App) SaveNovel(novel Novel) error {
	novel.UpdatedAt = time.Now().Format(time.RFC3339)
	if novel.ID == "" {
		novel.ID = fmt.Sprintf("%d", time.Now().UnixMilli())
		novel.CreatedAt = novel.UpdatedAt
	}
	// recalculate word counts
	for i, ch := range novel.Chapters {
		novel.Chapters[i].WordCount = countWords(ch.Content)
	}
	data, err := json.MarshalIndent(novel, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(a.novelPath(novel.ID), data, 0644)
}

func (a *App) DeleteNovel(id string) error {
	return os.Remove(a.novelPath(id))
}

func countWords(s string) int {
	if s == "" {
		return 0
	}
	words := 0
	inWord := false
	for _, r := range s {
		if r == ' ' || r == '\n' || r == '\t' || r == '\r' {
			inWord = false
		} else if !inWord {
			inWord = true
			words++
		}
	}
	return words
}
