#!/data/data/com.termux/files/usr/bin/bash
# Applies the 5.1.0 patch over your project. Every file that will be replaced is backed up first.
set -euo pipefail
PROJECT="${1:-/storage/emulated/0/VOLTAGE_EDU_AI}"
ZIP="${2:-$HOME/storage/downloads/VOLTAGE_EDU_AI_5.1.0_PATCH.zip}"
[ -d "$PROJECT" ] || { echo "Project folder not found: $PROJECT"; exit 1; }
[ -f "$ZIP" ] || { echo "ZIP not found: $ZIP"; exit 1; }
command -v unzip >/dev/null 2>&1 || pkg install -y unzip
STAMP=$(date +%Y%m%d_%H%M%S); BACKUP="$PROJECT/backups/before_5.1.0_$STAMP"; TMP="$HOME/vt510_$STAMP"
mkdir -p "$BACKUP" "$TMP"; unzip -oq "$ZIP" -d "$TMP"
SRC="$TMP/VOLTAGE_EDU_AI"; [ -d "$SRC" ] || { echo "Bad zip layout"; exit 1; }
( cd "$SRC" && find . -type f ) | while read -r f; do
  if [ -f "$PROJECT/$f" ]; then mkdir -p "$BACKUP/$(dirname "$f")"; cp -p "$PROJECT/$f" "$BACKUP/$f"; fi
done
for f in voltage_edu.db .env .voltage_key; do [ -f "$PROJECT/$f" ] && cp -p "$PROJECT/$f" "$BACKUP/$f" || true; done
cp -rp "$SRC/." "$PROJECT/"
[ -f "$PROJECT/teacher.js" ] && [ -f "$PROJECT/static/ui/teacher.js" ] && mv "$PROJECT/teacher.js" "$BACKUP/teacher.js.root_copy" || true
PY=$(command -v python3 || command -v python); "$PY" -m py_compile "$PROJECT/app.py"
echo "VOLTAGE EDU AI 5.1.0 applied. Backup: $BACKUP"
echo "Not touched: voltage_edu.db, .env, .voltage_key"
