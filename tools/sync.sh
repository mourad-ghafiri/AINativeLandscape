#!/usr/bin/env bash
# Regenerate everything derived from data/_src and data/taxonomy.js.
set -euo pipefail
cd "$(dirname "$0")/.."
node tools/build.mjs "$@"
node tools/gen-spec.mjs
node tools/check-geometry.mjs
node tools/fetch-logos.mjs --verify
node tools/check-app.mjs
