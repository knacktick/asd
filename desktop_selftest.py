from __future__ import annotations

import json
import threading
import time

import uvicorn
import webview


def start_server():
    from backend.api import app

    uvicorn.run(app, host="127.0.0.1", port=8765, log_level="warning")


def main():
    server = threading.Thread(target=start_server, daemon=True)
    server.start()
    time.sleep(1.0)

    window = webview.create_window(
        "Cube Trainer (self-test)",
        "http://127.0.0.1:8765/?selftest=1",
        width=1320,
        height=860,
    )

    result = {}

    def poll():
        for _ in range(180):
            time.sleep(0.5)
            try:
                raw = window.evaluate_js(
                    "window.__selftest ? JSON.stringify(window.__selftest) : ''"
                )
            except Exception:
                raw = ""
            if raw:
                result["data"] = json.loads(raw)
                break
        try:
            window.destroy()
        except Exception:
            pass

    threading.Timer(3.0, poll).start()
    webview.start()
    print("SELFTEST_RESULT:", json.dumps(result.get("data"), ensure_ascii=False))


if __name__ == "__main__":
    main()
