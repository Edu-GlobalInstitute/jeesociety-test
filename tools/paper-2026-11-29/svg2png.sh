#!/bin/bash
# Renders one SVG to PNG at exactly its declared size, via headless Chrome.
# Chrome gives real text layout and anti-aliasing, which a hand-rolled raster
# drawing cannot; the figures carry axis labels and component values, so text
# quality is the whole point.
set -euo pipefail
SVG="$1"; OUT="$2"; W="$3"; H="$4"
TMP="$(mktemp -t fig).html"
{
  echo '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff}svg{display:block}</style>'
  cat "$SVG"
} > "$TMP"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu --no-sandbox \
  --hide-scrollbars --force-device-scale-factor=2 --window-size="$W,$H" \
  --virtual-time-budget=4000 --screenshot="$OUT" "file://$TMP" >/dev/null 2>&1
rm -f "$TMP"
