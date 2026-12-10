from __future__ import annotations

import os
import socket
import sys
import tempfile
import threading
import time

import uvicorn
import webview

HOST = "127.0.0.1"
PORT = int(os.environ.get("CUBE_TRAINER_PORT", "8765"))


def _ensure_std_streams() -> None:
    if sys.stdout is not None and sys.stderr is not None:
        return
    path = os.path.join(tempfile.gettempdir(), "cube-trainer.log")
    stream = open(path, "a", encoding="utf-8")
    if sys.stdout is None:
        sys.stdout = stream
    if sys.stderr is None:
        sys.stderr = stream


def start_server() -> None:
    from backend.api import app

    uvicorn.run(app, host=HOST, port=PORT, log_level="warning")


def wait_for_server(timeout: float = 15.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with socket.create_connection((HOST, PORT), timeout=0.2):
                return True
        except OSError:
            time.sleep(0.05)
    return False


if __name__ == "__main__":
    _ensure_std_streams()

    server = threading.Thread(target=start_server, daemon=True)
    server.start()
    wait_for_server()

    webview.create_window(
        "Cube Trainer",
        f"http://{HOST}:{PORT}",
        width=1320,
        height=860,
        min_size=(1100, 700),
    )
    webview.start()
