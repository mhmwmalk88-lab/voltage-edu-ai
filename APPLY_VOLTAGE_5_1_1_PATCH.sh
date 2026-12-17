#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
APP="app.py"
GRADLE="android-app/app/build.gradle"
JAVA="android-app/app/src/main/java/com/voltage/eduai/MainActivity.java"

[ -f "$APP" ] && [ -f "$GRADLE" ] && [ -f "$JAVA" ] || {
  echo "ERROR: Run this script from the VOLTAGE_EDU_AI project root after extracting the patch."
  exit 1
}

python - <<'PY'
from pathlib import Path
app = Path('app.py')
gradle = Path('android-app/app/build.gradle')
a = app.read_text(encoding='utf-8')
g = gradle.read_text(encoding='utf-8')
if 'APP_VERSION = "5.1.0"' not in a or 'APP_VERSION_CODE = 8' not in a:
    raise SystemExit('STOP: app.py is not the expected 5.1.0 / code 8 version. No version files changed.')
if "versionName '5.1.0'" not in g or 'versionCode 8' not in g:
    raise SystemExit("STOP: build.gradle is not the expected 5.1.0 / code 8 version. No version files changed.")
a = a.replace('APP_VERSION = "5.1.0"', 'APP_VERSION = "5.1.1"', 1)
a = a.replace('APP_VERSION_CODE = 8', 'APP_VERSION_CODE = 9', 1)
g = g.replace("versionName '5.1.0'", "versionName '5.1.1'", 1)
g = g.replace('versionCode 8', 'versionCode 9', 1)
app.write_text(a, encoding='utf-8')
gradle.write_text(g, encoding='utf-8')
print('Version updated: 5.1.1 (versionCode 9)')
PY

cat <<'EOF'

Patch applied.
Changes:
- Android WebView PDF chooser enabled.
- JavaScript prompt enabled for the "اكتب اسم درس" button.
- App version raised to 5.1.1 / code 9 so the in-app updater can detect it.

Next:
  git status --short
  git add app.py android-app/app/build.gradle android-app/app/src/main/java/com/voltage/eduai/MainActivity.java RELEASE_NOTES_AR.txt
  git diff --cached --name-status

Do not push until the GitHub Actions signing setup has been checked.
EOF
