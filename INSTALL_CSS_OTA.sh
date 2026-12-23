#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT="/storage/emulated/0/VOLTAGE_EDU_AI"
HERE="$(cd "$(dirname "$0")" && pwd)"
[ -f "$HERE/app.py" ] && [ -f "$HERE/main.js" ] && [ -f "$HERE/index.html" ] && [ -f "$HERE/ota/v1.css" ] && [ -f "$HERE/ota/style-update.json" ] || { echo "Missing update files. Keep the supplied folder structure intact."; exit 1; }
[ -d "$PROJECT/static/v1" ] || { echo "Project not found: $PROJECT"; exit 1; }
STAMP="$(date +%Y%m%d_%H%M%S)"
mkdir -p "$PROJECT/backups/css_ota_$STAMP" "$PROJECT/ota"
cp "$PROJECT/app.py" "$PROJECT/backups/css_ota_$STAMP/app.py"
cp "$PROJECT/static/v1/main.js" "$PROJECT/backups/css_ota_$STAMP/main.js"
cp "$PROJECT/static/v1/index.html" "$PROJECT/backups/css_ota_$STAMP/index.html"
cp "$HERE/app.py" "$PROJECT/app.py"
cp "$HERE/main.js" "$PROJECT/static/v1/main.js"
cp "$HERE/index.html" "$PROJECT/static/v1/index.html"
cp "$HERE/ota/v1.css" "$PROJECT/ota/v1.css"
cp "$HERE/ota/style-update.json" "$PROJECT/ota/style-update.json"
python -m py_compile "$PROJECT/app.py"
node --check "$PROJECT/static/v1/main.js"
echo "CSS OTA installed. Backup: $PROJECT/backups/css_ota_$STAMP"
echo "Next: push ota/style-update.json and ota/v1.css to GitHub main branch."
