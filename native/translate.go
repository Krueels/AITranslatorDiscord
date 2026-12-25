package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

const (
	model     = "claude-haiku-5-5"
	timeout   = 28 * time.Second
	maxText   = 4000
	cacheSize = 500
)

type request struct {
	Text       string `json:"text"`
	Direction  string `json:"direction"`
	TargetLang string `json:"targetLang"`
	Tone       string `json:"tone"`
	Fresh      bool   `json:"fresh"`
}

type result struct {
	Translation string
	Emotion     string
}

var (
	mu          sync.Mutex
	cache       = map[string]result{}
	cacheOrder  []string
	unsupported = map[string]bool{}
	slots       = make(chan struct{}, 2)

	spaces  = regexp.MustCompile(`[ \t]+`)
	tagText = regexp.MustCompile(`(?s)<t>(.*?)</t>`)
	tagFeel = regexp.MustCompile(`(?s)<emotion>(.*?)</emotion>`)
	tagMsg  = regexp.MustCompile(`</?msg>`)
	blocked = []string{"ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_BASE_URL", "ANTHROPIC_MODEL",
		"CLAUDE_CODE_USE_BEDROCK", "CLAUDE_CODE_USE_VERTEX", "CLAUDE_CODE_USE_FOUNDRY"}
	// Flags that cut extra context; each is dropped if the installed CLI does not know it.
	optional = [][]string{{"--effort", "low"}, {"--safe-mode"}, {"--tools", ""}, {"--strict-mcp-config"},
		{"--setting-sources", ""}, {"--disable-slash-commands"}, {"--no-session-persistence"}}
)

// The browser does not always pass the full PATH, so also check the usual locations.
func findClaude() (string, error) {
	name := "claude"
	if runtime.GOOS == "windows" {
		name = "claude.exe"
	}
	if path, err := exec.LookPath(name); err == nil {
		return path, nil
	}
	home, _ := os.UserHomeDir()
	for _, dir := range []string{filepath.Join(home, ".local", "bin"), "/opt/homebrew/bin", "/usr/local/bin"} {
		path := filepath.Join(dir, name)
		if info, err := os.Stat(path); err == nil && !info.IsDir() {
			return path, nil
		}
	}
	return "", errors.New("Claude Code not found. Install it and sign in.")
}

func cleanEnv() []string {
	var env []string
next:
	for _, item := range os.Environ() {
		for _, name := range blocked {
			if strings.HasPrefix(strings.ToUpper(item), name+"=") {
				continue next
			}
		}
		env = append(env, item)
	}
	return append(env, "MAX_THINKING_TOKENS=0", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1")
}

func claudeCommand(ctx context.Context, args ...string) (*exec.Cmd, error) {
	claude, err := findClaude()
	if err != nil {
		return nil, err
	}
	// Empty folder, so no project context gets loaded.
	cwd := filepath.Join(installDir(), "claude-cwd")
	if err := os.MkdirAll(cwd, 0o755); err != nil {
		return nil, err
	}
	cmd := exec.CommandContext(ctx, claude, args...)
	cmd.Dir, cmd.Env = cwd, cleanEnv()
	hideWindow(cmd)
	return cmd, nil
}

func runClaude(message, system string) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	select {
	case slots <- struct{}{}:
		defer func() { <-slots }()
	case <-ctx.Done():
		return "", errors.New("Too many translations at once, try again.")
	}
	for {
		args := []string{"-p", "--system-prompt", system, "--model", model}
		mu.Lock()
		for _, flag := range optional {
			if !unsupported[flag[0]] {
				args = append(args, flag...)
			}
		}
		mu.Unlock()
		cmd, err := claudeCommand(ctx, args...)
		if err != nil {
			return "", err
		}
		var stdout, stderr bytes.Buffer
		cmd.Stdin, cmd.Stdout, cmd.Stderr = strings.NewReader(message), &stdout, &stderr
		err = cmd.Run()
		if ctx.Err() != nil {
			return "", errors.New("Claude took too long to answer.")
		}
		if err == nil {
			return stdout.String(), nil
		}
		rejected := ""
		mu.Lock()
		for _, flag := range optional {
			if !unsupported[flag[0]] && strings.Contains(stderr.String(), flag[0]) {
				rejected, unsupported[flag[0]] = flag[0], true
				break
			}
		}
		mu.Unlock()
		if rejected == "" {
			detail := []rune(strings.TrimSpace(stderr.String() + stdout.String()))
			if len(detail) > 300 {
				detail = detail[len(detail)-300:]
			}
			return "", fmt.Errorf("Claude Code error: %s", string(detail))
		}
	}
}

// Returns false when the answer is not a trustworthy translation (e.g. a model remark).
func parseReply(raw, direction, source string) (result, bool) {
	var out result
	found := tagText.FindStringSubmatch(raw)
	if found == nil {
		return out, false
	}
	out.Translation = strings.TrimSpace(tagMsg.ReplaceAllString(found[1], ""))
	if out.Translation == "" || utf8.RuneCountInString(out.Translation) > 4*utf8.RuneCountInString(source)+80 {
		return out, false
	}
	if feel := tagFeel.FindStringSubmatch(raw); direction == "in" && feel != nil {
		runes := []rune(strings.TrimSpace(feel[1]))
		out.Emotion = string(runes[:min(len(runes), 40)])
	}
	return out, true
}

func translate(req request) (result, error) {
	var none result
	text := strings.TrimSpace(spaces.ReplaceAllString(req.Text, " "))
	switch {
	case text == "":
		return none, errors.New("Empty message.")
	case utf8.RuneCountInString(text) > maxText:
		return none, fmt.Errorf("Message longer than %d characters.", maxText)
	case req.Direction != "in" && req.Direction != "out":
		return none, errors.New("Invalid direction.")
	}
	lang, tone := req.TargetLang, req.Tone
	if req.Direction == "in" {
		tone = "normal"
	}
	if langs[lang] == "" || tones[tone] == "" {
		return none, errors.New("Unsupported language or tone.")
	}

	language := langs[lang]
	system := basePrompt + fmt.Sprintf("Common abbreviations and slang in %s, when fitting: %s.\n", language, slang[lang])
	var message string
	if req.Direction == "in" {
		system += fmt.Sprintf("Target language: %s. ", language) + taskIn + finalRuleIn
		message = fmt.Sprintf("Give the <emotion> and translate into %s.", strings.ToUpper(language))
	} else {
		system += fmt.Sprintf("Output language: %s. Tone: %s", strings.ToUpper(language), tones[tone])
		if lang == "en" {
			system += "\nTone example: " + examplesEN[tone]
		}
		system += fmt.Sprintf("\nThe answer must be entirely in %s.", language) + finalRule
		message = fmt.Sprintf("Translate into %s, tone %s. Answer only in %s.", strings.ToUpper(language),
			strings.ToUpper(tone), strings.ToUpper(language))
	}
	message += "\n<msg>\n" + text + "\n</msg>"

	keyBytes, _ := json.Marshal([]string{req.Direction, lang, tone, text})
	key := string(keyBytes)
	if !req.Fresh {
		mu.Lock()
		hit, ok := cache[key]
		mu.Unlock()
		if ok {
			return hit, nil
		}
	}
	for range 2 {
		raw, err := runClaude(message, system)
		if err != nil {
			return none, err
		}
		if out, ok := parseReply(raw, req.Direction, text); ok {
			mu.Lock()
			if _, ok := cache[key]; !ok {
				cacheOrder = append(cacheOrder, key)
			}
			cache[key] = out
			if len(cacheOrder) > cacheSize {
				delete(cache, cacheOrder[0])
				cacheOrder = cacheOrder[1:]
			}
			mu.Unlock()
			return out, nil
		}
	}
	return none, errors.New("Claude did not return a valid translation, try again.")
}
