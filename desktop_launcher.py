# VOLTAGE EDU AI - Standalone Windows Desktop Launcher
import os
import sys
import time
import socket
import threading
from pathlib import Path

# Keep user data outside the packaged EXE.
local_app_data = Path(os.environ.get("LOCALAPPDATA", str(Path.home())))
data_dir = local_app_data / "VOLTAGE EDU AI"
data_dir.mkdir(parents=True, exist_ok=True)

os.environ["VOLTAGE_DATA_DIR"] = str(data_dir)

# Pick an available local port.
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]

os.environ["HOST"] = "127.0.0.1"
os.environ["PORT"] = str(port)

from PySide6.QtWidgets import QApplication, QMainWindow, QMessageBox
from PySide6.QtGui import QIcon
from PySide6.QtCore import QUrl
from PySide6.QtWebEngineWidgets import QWebEngineView

import requests
from app import start_server


def resource_path(relative):
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return base / relative


def main():
    qt_app = QApplication(sys.argv)
    qt_app.setApplicationName("VOLTAGE EDU AI")

    logo = resource_path("branding/voltage-logo.png")
    if logo.exists():
        qt_app.setWindowIcon(QIcon(str(logo)))

    server_thread = threading.Thread(target=start_server, daemon=True)
    server_thread.start()

    url = f"http://127.0.0.1:{port}"

    # Wait until Flask is ready.
    ready = False
    for _ in range(90):
        try:
            response = requests.get(url + "/api/status", timeout=2)
            if response.ok:
                ready = True
                break
        except requests.RequestException:
            pass
        time.sleep(1)

    if not ready:
        QMessageBox.critical(
            None,
            "VOLTAGE EDU AI",
            "تعذر تشغيل خادم التطبيق. أعد تشغيل البرنامج وحاول مرة أخرى."
        )
        return 1

    window = QMainWindow()
    window.setWindowTitle("VOLTAGE EDU AI")
    window.resize(1440, 900)
    window.setMinimumSize(900, 600)

    if logo.exists():
        window.setWindowIcon(QIcon(str(logo)))

    from PySide6.QtWebEngineCore import QWebEngineSettings
    browser = QWebEngineView()
    browser.settings().setAttribute(QWebEngineSettings.WebAttribute.PlaybackRequiresUserGesture, False)
    browser.setUrl(QUrl(url))
    window.setCentralWidget(browser)

    window.show()
    return qt_app.exec()


if __name__ == "__main__":
    sys.exit(main())
