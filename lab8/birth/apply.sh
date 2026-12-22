#!/bin/sh
# apply.sh <page.html>: makes the whole change on a page that does not have it yet.
set -e
d=$(cd "$(dirname "$0")" && pwd)
python3 "$d/edit_engine.py" "$1"
python3 "$d/edit_scene.py" "$1"
python3 "$d/edit_page.py" "$1"
