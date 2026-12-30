#!/usr/bin/env bash
# Linux runner, after npm run build. Only materialize links internal to Nitro.
set -euo pipefail
[[ -d .output && ! -L .output && ! -e vibe-dist && ! -L vibe-dist ]]
root=$(realpath -e .output)
find .output ! -type d ! -type f -print0 | while IFS= read -r -d '' file; do
  if [[ ! -L "$file" ]] || ! target=$(realpath -e -- "$file") || [[ $target != "$root/"* ]]; then
    echo "Unsafe build entry: $file" >&2
    exit 1
  fi
done
# cp -L rejects cycles. The Action still checks every resulting file before packing.
cp -RL .output vibe-dist
