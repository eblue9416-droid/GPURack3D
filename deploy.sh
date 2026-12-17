#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node build-locales.cjs
if [[ "${1:-local}" != local ]]; then node revision.cjs; fi
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/textures"
cp {index,rubin,about,calculator,changelog,contact,privacy,specs,vram}.html {aisle,tray,wall,og-preview}.jpg robots.txt sitemap.xml llms.txt "$stage/"
cp textures/{cdu_front,real_nvl8_front,real_power110kw,real_q3400,real_sn2201,real_sn5600}.jpg "$stage/textures/"
digest=$(cd "$stage"; shasum -a 256 *.* textures/*.jpg | shasum -a 256 | cut -d' ' -f1)
echo "GPURack3D  $digest"
case "${1:-local}" in
  check) find "$stage" -type f | wc -l ;;
  local)
    (for i in {1..50}; do
      if curl -fsS http://127.0.0.1:8790/ 2>/dev/null | cmp -s - "$stage/index.html"; then
        open http://127.0.0.1:8790/; break
      fi
      sleep 1
    done) &
    watcher=$!
    trap 'kill "$watcher" 2>/dev/null || :; rm -rf "$stage"' EXIT
    wrangler pages dev "$stage" --ip 127.0.0.1 --port 8790 --compatibility-date 2026-12-10 ;;
  preview|production)
    project=${CLOUDFLARE_PAGES_PROJECT:?Set CLOUDFLARE_PAGES_PROJECT before deploying}
    branch=site-preview
    if [[ "$1" == production ]]; then
      [[ "${2:-}" == "$digest" ]] || { echo '请传入已验收版本的完整 SHA-256'; exit 1; }
      branch=main
    fi
    wrangler pages deploy "$stage" --project-name="$project" --branch="$branch" --commit-dirty=true ;;
  *) exit 2 ;;
esac
