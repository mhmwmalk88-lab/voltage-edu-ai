# VOLTAGE EDU AI - Standalone Windows Desktop Launcher
import os
import sys
from pathlib import Path

from PySide6.QtWidgets import QApplication, QMainWindow, QMessageBox
from PySide6.QtGui import QIcon
from PySide6.QtCore import QUrl
from PySide6.QtWebEngineWidgets import QWebEngineView

REMOTE_APP_URL = "http://78.154.103.30:13395"

def resource_path(relative):
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return base / relative

def main():
    qt_app = QApplication(sys.argv)
    qt_app.setApplicationName("VOLTAGE EDU AI")

    logo = resource_path("branding/voltage-logo.png")
    window = QMainWindow()
    window.setWindowTitle("VOLTAGE EDU AI")
    window.resize(1440, 900)
    window.setMinimumSize(900, 600)
    if logo.exists():
        qt_app.setWindowIcon(QIcon(str(logo)))
        window.setWindowIcon(QIcon(str(logo)))

    browser = QWebEngineView()
    browser.loadFinished.connect(lambda ok: None if ok else QMessageBox.warning(
        window, "VOLTAGE EDU AI",
        "تعذر تحميل الموقع. تأكد من اتصال الإنترنت وحاول مرة أخرى."
    ))
    window.setCentralWidget(browser)
    browser.setUrl(QUrl(REMOTE_APP_URL))
    window.show()
    return qt_app.exec()

if __name__ == "__main__":
    sys.exit(main())
