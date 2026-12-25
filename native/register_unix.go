//go:build !windows

package main

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
)

func hideWindow(*exec.Cmd) {}

func removeDir(dir string) error { return os.RemoveAll(dir) }

func register(_ string, manifest []byte, remove bool) error {
	base, err := os.UserConfigDir()
	if err != nil {
		return err
	}
	browsers := []string{"BraveSoftware/Brave-Browser", "google-chrome", "chromium", "microsoft-edge"}
	if runtime.GOOS == "darwin" {
		browsers = []string{"BraveSoftware/Brave-Browser", "Google/Chrome", "Chromium", "Microsoft Edge"}
	}
	found := false
	for _, browser := range browsers {
		config := filepath.Join(base, browser)
		if info, err := os.Stat(config); err != nil || !info.IsDir() {
			continue
		}
		found = true
		target := filepath.Join(config, "NativeMessagingHosts", hostName+".json")
		if remove {
			if err := os.Remove(target); err != nil && !errors.Is(err, os.ErrNotExist) {
				return err
			}
		} else {
			if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
				return err
			}
			if err := os.WriteFile(target, manifest, 0o644); err != nil {
				return err
			}
		}
		fmt.Println("OK:", target)
	}
	if !found {
		return errors.New("nenhum navegador compatível encontrado (Brave, Chrome, Chromium, Edge)")
	}
	return nil
}
