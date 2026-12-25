package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
)

// Evita que uma janela de console pisque a cada tradução.
func hideWindow(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
}

// O Windows não apaga um .exe em execução: se falhar, agenda a remoção para depois que ele fechar.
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

// No Windows o registro do host é uma chave em HKEY_CURRENT_USER (não precisa de administrador).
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
			exec.Command("reg", "delete", key, "/f").Run() // a chave pode não existir
			continue
		}
		if out, err := exec.Command("reg", "add", key, "/ve", "/t", "REG_SZ", "/d", file, "/f").CombinedOutput(); err != nil {
			return fmt.Errorf("registro do Windows: %s", out)
		}
		fmt.Println("OK:", key)
	}
	return nil
}
