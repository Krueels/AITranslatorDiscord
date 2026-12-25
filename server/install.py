#!/usr/bin/env python3
"""Registra o tradutor no Brave/Chrome (Linux). Rode uma vez, e de novo se mover a pasta.

Para desfazer: python3 server/install.py --remove
"""

import base64
import hashlib
import json
import sys
from pathlib import Path

HOST_NAME = "com.aitranslator.discord"
ROOT = Path(__file__).resolve().parent.parent
BROWSERS = (
    "BraveSoftware/Brave-Browser",
    "google-chrome",
    "chromium",
)


def extension_id():
    """O ID vem da chave pública fixada no manifest.json."""
    key = json.loads((ROOT / "extension" / "manifest.json").read_text())["key"]
    digest = hashlib.sha256(base64.b64decode(key)).hexdigest()[:32]
    return "".join(chr(ord("a") + int(char, 16)) for char in digest)


def main():
    host = ROOT / "server" / "native_host.py"
    manifest = {
        "name": HOST_NAME,
        "description": "Tradutor do Discord com Claude Code local",
        "path": str(host),
        "type": "stdio",
        "allowed_origins": [f"chrome-extension://{extension_id()}/"],
    }
    remove = "--remove" in sys.argv
    if not remove:
        host.chmod(0o755)

    found = False
    for browser in BROWSERS:
        config = Path.home() / ".config" / browser
        if not config.is_dir():
            continue
        found = True
        target = config / "NativeMessagingHosts" / f"{HOST_NAME}.json"
        if remove:
            target.unlink(missing_ok=True)
            print(f"Removido: {target}")
        else:
            target.parent.mkdir(exist_ok=True)
            target.write_text(json.dumps(manifest, indent=2) + "\n")
            print(f"Registrado: {target}")
    if not found:
        sys.exit("Nenhuma pasta de configuração do Brave/Chrome/Chromium encontrada.")


if __name__ == "__main__":
    main()
