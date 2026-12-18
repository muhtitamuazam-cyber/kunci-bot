#!/usr/bin/env bash
set -euo pipefail

# Run the unit/integration suite on a temporary archive of the repository so
# tests can never touch the production data/ directory. On the VPS, running
# `npm test` directly inside /opt/kunci-bot would rewrite data/ JSON files and
# could upload test snapshots to PostgreSQL on the next bot start.

if [ $# -ge 1 ]; then
  APP_DIR="$(cd "$1" && pwd -P)"
else
  APP_DIR="/opt/kunci-bot"
fi
if [ ! -d "$APP_DIR/.git" ]; then
  printf 'usage: %s [/opt/kunci-bot]\n' "$0" >&2
  exit 2
fi
if [ ! -d "$APP_DIR/node_modules" ]; then
  printf 'node_modules belum ada di %s; jalankan npm ci dulu.\n' "$APP_DIR" >&2
  exit 2
fi

TEST_DIR="$(mktemp -d /tmp/kunci-bot-test.XXXXXX)"
trap 'rm -rf "$TEST_DIR"' EXIT

git -c safe.directory="$APP_DIR" -C "$APP_DIR" archive HEAD | tar -x -C "$TEST_DIR"
ln -s "$APP_DIR/node_modules" "$TEST_DIR/node_modules"
cd "$TEST_DIR"
node --test test/*.test.js
