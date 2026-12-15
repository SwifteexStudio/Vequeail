#!/data/data/com.termux/files/usr/bin/bash
set -e
cd "$(dirname "$0")"
echo "Installing Vequeail dependencies without package install hooks..."
npm install --ignore-scripts --no-audit --no-fund
if [ -f node_modules/@esbuild/android-arm64/bin/esbuild ]; then
  chmod +x node_modules/@esbuild/android-arm64/bin/esbuild
fi
if [ -f node_modules/esbuild/install.js ]; then
  node node_modules/esbuild/install.js
fi
echo "Installation complete. Start Vequeail with: npm run dev"
