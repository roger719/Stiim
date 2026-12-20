#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${DECKY_PLUGINS_DIR:-/home/deck/homebrew/plugins}/decky-iisu"

if [[ ! -f "$SCRIPT_DIR/dist/index.js" ]]; then
  echo "Erreur: dist/index.js introuvable. Lancez d'abord 'pnpm install && pnpm run build'."
  exit 1
fi

echo "Installation de decky-iisu dans $TARGET_DIR..."
sudo mkdir -p "$TARGET_DIR/dist"
sudo cp "$SCRIPT_DIR/dist/index.js" "$TARGET_DIR/dist/index.js"
sudo cp "$SCRIPT_DIR/plugin.json" "$TARGET_DIR/plugin.json"
sudo cp "$SCRIPT_DIR/package.json" "$TARGET_DIR/package.json"
sudo cp "$SCRIPT_DIR/main.py" "$TARGET_DIR/main.py"
sudo chmod -R 755 "$TARGET_DIR"

echo "Redémarrage de Decky Loader..."
sudo systemctl restart plugin_loader || echo "Redémarrez Decky Loader manuellement pour charger le plugin."
echo "Terminé !"
