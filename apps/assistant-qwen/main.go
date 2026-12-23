package main

import (
	_ "embed"
	"os"
	"os/exec"
	"path/filepath"
)

//go:embed lancer-qwen.ps1
var script []byte

func main() {
	p := filepath.Join(os.TempDir(), "lancer-qwen-agence.ps1")
	if err := os.WriteFile(p, script, 0o644); err != nil {
		os.Exit(1)
	}
	args := append([]string{"-NoProfile", "-ExecutionPolicy", "Bypass", "-File", p}, os.Args[1:]...)
	cmd := exec.Command("powershell.exe", args...)
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	_ = cmd.Run()
	os.Stdout.WriteString("\nAppuie sur Entrée pour fermer...")
	b := make([]byte, 1)
	os.Stdin.Read(b)
}
