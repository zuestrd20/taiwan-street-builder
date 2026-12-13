#!/usr/bin/env bash
# Args: an empty/nonexistent output directory that will be published at the base below.
# Requirements: Node >=22.12, npm, Python 3, Git; outbound access to GitHub and npm.
set -euo pipefail
pin=dc6db1187aa241887afb423b1ba26b76fdf4d4b1
base=/taiwan-street-builder/little-city/
out="${1:?Usage: bash build-little-city.sh OUTPUT_DIR}"
mkdir -p -- "$out"
out="$(cd "$out" && pwd -P)"
if [ -n "$(ls -A -- "$out")" ]; then echo "Output must be empty: $out" >&2; exit 1; fi
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
git -C "$tmp" init -q
git -C "$tmp" fetch -q --depth=1 https://github.com/yaoderek/littlecity.io.git "$pin"
git -C "$tmp" checkout -q --detach FETCH_HEAD
test "$(git -C "$tmp" rev-parse HEAD)" = "$pin"
recipe_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$tmp"
git apply --check "$recipe_dir/taiwan-cottage.patch"
git apply "$recipe_dir/taiwan-cottage.patch"
cat >.env.production <<'VITE_ENV'
VITE_POSTHOG_KEY=
VITE_POSTHOG_HOST=
VITE_FORUM_URL=
VITE_ENV
python3 - <<'PY'
from pathlib import Path
import json
p = Path('public/manifest.webmanifest')
data = json.loads(p.read_text())
data['start_url'] = './'
data['scope'] = './'
for icon in data['icons']:
    icon['src'] = './' + icon['src'].lstrip('/')
p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
p = Path('index.html')
s = p.read_text()
s = s.replace('href="/about/"', 'href="https://littlecity.io/about/"')
s = s.replace('href="/guide/"', 'href="https://littlecity.io/guide/"')
s = s.replace('Works on computers, iPhone, iPad and Android. Made by Derek Yao.', 'Works on computers, iPhone, iPad and Android. Made by Derek Yao and contributors; this is an independently hosted, MIT-licensed copy with analytics turned off.')
s = s.replace('</a></nav>', '</a> · <a href="https://github.com/yaoderek/littlecity.io" tabindex="-1">Original source</a></nav>')
p.write_text(s)
PY
npm ci --no-audit --no-fund
npm run typecheck
npm test -- --maxWorkers=2 src/gen/house src/life scenarios/scenarios.test.ts
VITE_POSTHOG_KEY= VITE_POSTHOG_HOST= VITE_FORUM_URL= ./node_modules/.bin/vite build --base "$base"
test -e dist/index.html
grep -Fq "$base" dist/index.html
if find dist/assets -iname '*posthog*' | grep -q .; then echo 'Unexpected analytics bundle' >&2; exit 1; fi
cp LICENSE dist/LICENSE
cp node_modules/three/LICENSE dist/LICENSE-three.txt
rm -- dist/7c1f4e2a9b8d4c6e8a5f3b2d1e0c9a87.txt dist/robots.txt dist/llms.txt dist/move.html
cat >dist/ATTRIBUTION.txt <<'NOTICE'
Little City by Derek Yao and contributors (with Nano-AI).
Original website: https://littlecity.io/
Original source: https://github.com/yaoderek/littlecity.io/tree/dc6db1187aa241887afb423b1ba26b76fdf4d4b1
MIT: see LICENSE. Three.js: see LICENSE-three.txt.
Town, residents and buildings use code-drawn geometry; no external 3D models were added.
The upstream game soundtrack consists of original scores generated with FreePats' CC0
Upright Piano KW soundfont: https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html
The published MP3 files are original game assets; the soundfont itself is not distributed here.
Independent build: adapted GitHub Pages paths, omitted tracking and external community integrations,
and removed old-domain migration and verification files. Optional Taiwan cottage appearance only; no changes to simulation or building controls.
NOTICE
cp -a dist/. "$out/"
