<p align="center"><img src="assets/logo.svg" width="96" alt="Logo"></p>

# Discord Chat Translator (Claude)

Brave/Chrome extension (Manifest V3) that translates Discord Web messages in a natural chat style,
using your own Claude Code CLI with your paid subscription. No API key.

> Requires a paid Claude Code plan (Pro, Max, Team or Enterprise). The free plan does not work.
> Independent project, not affiliated with Discord or Anthropic.

## Features

- **Reading:** a **Translate** button on each message, showing the translation and the likely mood
  (an estimate). The language follows your browser and can be changed with **Read in**.
- **Writing:** English (default), Spanish, Portuguese, Japanese, French, German and Russian, in the
  `Kind`, `Mild`, `Normal` (default), `Buddy` and `Aggressive` tones.
- **Preview:** replace in chat, regenerate or close.
- **Translate on send** (on by default): Enter or the send button translates and sends without review.
  Turn it off in the bar. If the translation fails, nothing is sent.
- **Setup window** in English, Portuguese or Spanish, reopened from the extension icon.

## Installation

1. Install [Claude Code](https://code.claude.com/docs/en/setup) and sign in.
2. Download this repository (**Code > Download ZIP**) and extract it.
3. In `brave://extensions` (or `chrome://extensions`), enable **Developer mode**, click **Load
   unpacked** and choose the `extension` folder.
4. In the window that opens, download the installer for your system, run it and click **Check
   installation**.
5. Reload Discord (F5).

The installers are not digitally signed, so Windows and macOS may show a warning.

### Uninstall

Use **Uninstall** in the extension window. Manually: open the installer again, type `R` and press
Enter, then remove the extension in the browser.

## Project layout

- `extension/`: the extension and the compiled installers.
- `native/`: Go program that is both the installer and the bridge between the browser and Claude Code
  (Native Messaging). Started on demand, closes after 10 idle minutes.
- `build.sh`: rebuilds installers and icons (needs Go and `rsvg-convert`).

## Limitations

- Tested on Linux with Brave and a page that imitates Discord. **The Windows and macOS builds compile
  but have not been run.**
- The model can be wrong, even reversing the meaning of a sentence. Review important conversations.
- Mentions replaced in the text become plain text and may not notify the person.
- If Discord changes its HTML, the buttons may disappear (selectors at the top of
  `extension/content.js`).

## IMPORTANT TO KNOW

- How it works: the text goes to a small program on your computer, which calls your own Claude Code and returns the translation.
- It uses Claude Haiku 5.5 with effort low, no tools and no extra context, to spend as little of your quota as possible.
- It only calls Claude when you ask for a translation or send a message with “Translate on send” on. Repeated translations come from memory. An invalid answer is retried once.
- On your computer, the installer only copies the program to your user folder and registers it in the browser. No administrator rights and no start with the system.
- The program only runs while in use and closes after 10 idle minutes. The extension only acts on the Discord website.
- It is not a virus: it does not read your passwords or login, does not mine, shows no ads and sends nothing to the author. The source code is open to inspection.
- Privacy: translated text, including other people's messages, is sent to Anthropic through your account.
- Modifying Discord may be against its Terms of Service. Use at your own risk.
