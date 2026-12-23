#!/bin/sh
# Brings riptide/ and natives/ up to a Riptide checkout, and writes down which commit it is.
#   tools/sync_riptide.sh <path to a Riptide git checkout>
# Left out, because they aren't code or belong to others: art, screenshots, store pictures and the Pricedown heading letters
# (without them the menu's headings use its normal font). Get those from https://github.com/Dev-gu/Riptide.
set -e
from=${1:?"give the path to a Riptide git checkout"}
here=$(cd "$(dirname "$0")/.." && pwd)
new=$(mktemp -d "$here/.riptide-XXXXXX")
trap 'rm -rf "$new"' EXIT
git -C "$from" archive HEAD | tar -x -C "$new"
rm -rf "$new/art" "$new/docs/screenshots" "$new/docs/portwatch" "$new/data/pricedown" "$new/.github" "$new/tools/banner_preview.png" "$new/tools/pricedown_preview.png"
test -f "$new/src/version.h" || { echo "that is not a Riptide checkout" >&2; exit 1; }
printf 'https://github.com/Dev-gu/Riptide\ncommit %s\n' "$(git -C "$from" rev-parse HEAD)" > "$new/SNAPSHOT"
rm -rf "$here/riptide"
mv "$new" "$here/riptide"
chmod 755 "$here/riptide"
trap - EXIT
python3 "$here/natives/extract.py"
