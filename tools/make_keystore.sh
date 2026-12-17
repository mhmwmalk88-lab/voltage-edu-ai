#!/usr/bin/env bash
# Run ONCE. Creates the permanent signing key for VOLTAGE EDU AI and prints the 4 GitHub secrets.
# Every update must be signed with this same key, otherwise Android refuses to install it over the old app.
set -euo pipefail
command -v keytool >/dev/null 2>&1 || { echo "keytool not found. In Termux run: pkg install -y openjdk-17"; exit 1; }
OUT="${1:-$HOME/voltage-keystore}"
mkdir -p "$OUT"; chmod 700 "$OUT"
JKS="$OUT/voltage-release.jks"
[ -f "$JKS" ] && { echo "A keystore already exists at $JKS. Refusing to overwrite it (you would lose the ability to update installed apps)."; exit 1; }
PASS="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 20)"
ALIAS="voltage"
keytool -genkeypair -v -keystore "$JKS" -storetype PKCS12 -storepass "$PASS" -keypass "$PASS" \
  -alias "$ALIAS" -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=VOLTAGE EDU AI, O=VOLTAGE, C=EG" >/dev/null
B64="$OUT/voltage-release.jks.base64.txt"
base64 -w0 "$JKS" > "$B64" 2>/dev/null || base64 "$JKS" | tr -d '\n' > "$B64"
chmod 600 "$JKS" "$B64"
cat > "$OUT/SECRETS_README.txt" <<TXT
GitHub repo -> Settings -> Secrets and variables -> Actions -> New repository secret

KEYSTORE_BASE64   = (the whole content of $B64)
KEYSTORE_PASSWORD = $PASS
KEY_ALIAS         = $ALIAS
KEY_PASSWORD      = $PASS

KEEP A PRIVATE BACKUP of $JKS and this file (NOT in the git repo). Losing the key means every student must uninstall to update.
TXT
chmod 600 "$OUT/SECRETS_README.txt"
echo "Done. Open: $OUT/SECRETS_README.txt"
echo "KEYSTORE_PASSWORD / KEY_PASSWORD: $PASS"
echo "KEY_ALIAS: $ALIAS"
echo "KEYSTORE_BASE64 is in: $B64  (copy its content into the secret)"
