// Tradutor local: é o instalador (dois cliques) e o host de Native Messaging no mesmo arquivo.
package main

import (
	"bufio"
	"context"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"
)

const (
	hostName = "com.aitranslator.discord"
	version  = "2.0.0"
)

func installDir() string {
	base, err := os.UserConfigDir() // %AppData%, ~/Library/Application Support ou ~/.config
	if err != nil {
		base = "."
	}
	return filepath.Join(base, "discord-chat-translator")
}

func main() {
	if len(os.Args) > 1 && strings.HasPrefix(os.Args[1], "chrome-extension://") {
		serve(os.Stdin, os.Stdout)
		return
	}
	remove := len(os.Args) > 1 && os.Args[1] == "--remove"
	err := install(remove)
	switch {
	case err != nil:
		fmt.Println("\nFalhou / Failed:", err)
	case remove:
		fmt.Println("\nRemovido. / Removed.")
	default:
		fmt.Println("\nPronto! Volte ao navegador. / Done! Go back to your browser.")
		if _, err := findClaude(); err != nil {
			fmt.Println("Falta / Missing: Claude Code (https://code.claude.com/docs/en/setup)")
		}
	}
	if remove {
		fmt.Print("Enter para fechar / Press Enter to close ")
	} else {
		fmt.Print("Enter para fechar / to close   (R + Enter: desinstalar / uninstall) ")
	}
	answer, _ := bufio.NewReader(os.Stdin).ReadString('\n')
	if !remove && strings.EqualFold(strings.TrimSpace(answer), "r") {
		if err = install(true); err == nil {
			fmt.Println("Removido. / Removed.")
		} else {
			fmt.Println("Falhou / Failed:", err)
		}
		time.Sleep(3 * time.Second)
	}
	if err != nil {
		os.Exit(1)
	}
}

func install(remove bool) error {
	dir := installDir()
	exe := filepath.Join(dir, "translator")
	if runtime.GOOS == "windows" {
		exe += ".exe"
	}
	manifest, err := json.MarshalIndent(map[string]any{
		"name": hostName, "description": "Discord chat translator (local Claude Code)",
		"path": exe, "type": "stdio",
		"allowed_origins": []string{"chrome-extension://" + extensionID + "/"},
	}, "", "  ")
	if err != nil {
		return err
	}
	if !remove {
		self, err := os.Executable()
		if err != nil {
			return err
		}
		data, err := os.ReadFile(self)
		if err != nil {
			return err
		}
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
		// Grava ao lado e renomeia: funciona mesmo com a versão antiga em execução (menos no Windows).
		if err := os.WriteFile(exe+".new", data, 0o755); err != nil {
			return err
		}
		if err := os.Rename(exe+".new", exe); err != nil {
			return fmt.Errorf("feche o navegador e tente de novo: %w", err)
		}
	}
	if err := register(dir, manifest, remove); err != nil {
		return err
	}
	if remove {
		return removeDir(dir)
	}
	return nil
}

func serve(in io.Reader, out io.Writer) {
	os.Stdout = os.Stderr // o stdout do processo pertence ao protocolo
	var lock sync.Mutex
	send := func(reply map[string]any) {
		data, _ := json.Marshal(reply)
		lock.Lock()
		defer lock.Unlock()
		binary.Write(out, binary.NativeEndian, uint32(len(data)))
		out.Write(data)
	}
	for {
		var size uint32
		if binary.Read(in, binary.NativeEndian, &size) != nil || size > 1<<20 {
			return // o navegador fechou a conexão
		}
		data := make([]byte, size)
		if _, err := io.ReadFull(in, data); err != nil {
			return
		}
		var msg struct {
			ID      int     `json:"id"`
			Type    string  `json:"type"`
			Payload request `json:"payload"`
		}
		if json.Unmarshal(data, &msg) != nil {
			continue
		}
		go func() {
			reply := map[string]any{"id": msg.ID}
			if msg.Type == "status" {
				reply["version"] = version
				reply["claude"], reply["loggedIn"] = claudeStatus()
			} else if msg.Type == "uninstall" {
				err := install(true)
				reply["removed"] = err == nil
			} else if res, err := translate(msg.Payload); err != nil {
				reply["error"] = err.Error()
			} else {
				reply["translation"] = res.Translation
				if res.Emotion != "" {
					reply["emotion"] = res.Emotion
				}
			}
			send(reply)
		}()
	}
}

// Só consulta o login local; não gasta cota.
func claudeStatus() (found, loggedIn bool) {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	cmd, err := claudeCommand(ctx, "auth", "status")
	if err != nil {
		return false, false
	}
	output, _ := cmd.Output()
	var status struct {
		LoggedIn bool `json:"loggedIn"`
	}
	json.Unmarshal(output, &status)
	return true, status.LoggedIn
}
