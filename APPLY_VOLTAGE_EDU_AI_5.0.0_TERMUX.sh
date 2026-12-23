#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT="${1:-/storage/emulated/0/VOLTAGE_EDU_AI}"
ZIP="${2:-$HOME/storage/downloads/VOLTAGE_EDU_AI_5.0.0_FULL.zip}"
[ -d "$PROJECT" ] || { echo "Project folder not found: $PROJECT"; exit 1; }
[ -f "$ZIP" ] || { echo "ZIP not found: $ZIP"; exit 1; }
command -v unzip >/dev/null 2>&1 || pkg install -y unzip
STAMP=$(date +%Y%m%d_%H%M%S); BACKUP="$PROJECT/backups/before_5.0.0_$STAMP"; mkdir -p "$BACKUP"
for f in app.py android-app/app/build.gradle; do
  if [ -f "$PROJECT/$f" ]; then mkdir -p "$BACKUP/$(dirname "$f")"; cp -p "$PROJECT/$f" "$BACKUP/$f"; fi
done
[ -d "$PROJECT/static" ] && cp -rp "$PROJECT/static" "$BACKUP/static" || true
TMP="$HOME/voltage_edu_500_$STAMP"; rm -rf "$TMP"; mkdir -p "$TMP"; unzip -oq "$ZIP" -d "$TMP"
cp -p "$TMP/VOLTAGE_EDU_AI/app.py" "$PROJECT/app.py"
mkdir -p "$PROJECT/static" "$PROJECT/tools"
cp -rp "$TMP/VOLTAGE_EDU_AI/static/." "$PROJECT/static/"
cp -rp "$TMP/VOLTAGE_EDU_AI/tools/." "$PROJECT/tools/"
cp -p "$TMP/VOLTAGE_EDU_AI/android-app/app/build.gradle" "$PROJECT/android-app/app/build.gradle"
python -m py_compile "$PROJECT/app.py"
echo "VOLTAGE EDU AI 5.0.0 applied. Backup: $BACKUP"
echo "Your .env and voltage_edu.db were not modified."
