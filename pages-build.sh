#!/bin/sh
# Cloudflare Pages (maisungapp.pages.dev) build step.
# Copies the current version folder (the one named in wrangler.toml [assets] directory) into dist/.
# Pages settings: Build command `sh pages-build.sh`, Build output directory `dist`. Never needs changing again.
set -e
dir=$(sed -n 's/^directory *= *"\.\/\(v[0-9][0-9]*\)".*/\1/p' wrangler.toml)
[ -n "$dir" ] && [ -d "$dir" ] || { echo "version folder not found in wrangler.toml"; exit 1; }
mkdir -p dist
cp -R "$dir"/. dist/
echo "Pages: serving $dir"
