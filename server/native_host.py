#!/usr/bin/env python3
"""Host de Native Messaging: o navegador abre este programa sozinho e o encerra quando não usa mais.

Protocolo: cada mensagem é um JSON precedido por 4 bytes com o tamanho.
"""

import json
import struct
import sys
import threading

# O stdout pertence ao protocolo; qualquer print() vai para o stderr.
OUTPUT = sys.stdout.buffer
sys.stdout = sys.stderr
sys.dont_write_bytecode = True

import server  # noqa: E402

write_lock = threading.Lock()


def send(message):
    data = json.dumps(message, ensure_ascii=False).encode()
    with write_lock:
        OUTPUT.write(struct.pack("=I", len(data)) + data)
        OUTPUT.flush()


def handle(message):
    try:
        reply = server.translate(message["payload"])
    except server.TranslateError as error:
        reply = {"error": str(error)}
    except Exception as error:
        print(f"[erro] {error!r}")
        reply = {"error": "Erro interno no tradutor local."}
    send({"id": message.get("id"), **reply})


def main():
    while True:
        header = sys.stdin.buffer.read(4)
        if len(header) < 4:  # o navegador fechou a conexão
            return
        message = json.loads(sys.stdin.buffer.read(struct.unpack("=I", header)[0]))
        threading.Thread(target=handle, args=(message,)).start()


if __name__ == "__main__":
    main()
