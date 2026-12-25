package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
)

// Keeps a console window from flashing on every translation.
func hideWindow(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
}

// Windows cannot delete a running .exe: if that fails, schedule removal for after it exits.
func removeDir(dir string) error {
	if os.RemoveAll(dir) == nil {
		return nil
	}
	cmd := exec.Command("cmd")
	cmd.Dir = os.TempDir()
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000,
		CmdLine: `cmd /c ping -n 6 127.0.0.1 >nul & rmdir /s /q "` + dir + `"`}
	return cmd.Start()
}

// On Windows the host is registered under HKEY_CURRENT_USER (no administrator needed).
func register(dir string, manifest []byte, remove bool) error {
	file := filepath.Join(dir, hostName+".json")
	if !remove {
		if err := os.WriteFile(file, manifest, 0o644); err != nil {
			return err
		}
	}
	for _, vendor := range []string{`Google\Chrome`, `BraveSoftware\Brave-Browser`, `Microsoft\Edge`, `Chromium`} {
		key := `HKCU\Software\` + vendor + `\NativeMessagingHosts\` + hostName
		if remove {
			exec.Command("reg", "delete", key, "/f").Run() // the key may not exist
			continue
		}
		if out, err := exec.Command("reg", "add", key, "/ve", "/t", "REG_SZ", "/d", file, "/f").CombinedOutput(); err != nil {
			return fmt.Errorf("Windows registry: %s", out)
		}
		fmt.Println("OK:", key)
	}
	return nil
}
