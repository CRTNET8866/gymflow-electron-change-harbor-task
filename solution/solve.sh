#!/usr/bin/env bash
# Reference solution for the GymFlow Electron requirement-change task.
set -euo pipefail

APP_DIR="${GYMFLOW_ROOT:-/app}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$APP_DIR"
git apply --whitespace=nowarn "$SCRIPT_DIR/reference.patch"
node --test
echo "reference change implemented and verified"
