#!/bin/sh
# Builds the page in tests/page with a Hemowind program, and compares the CSS with what the
# official compiler gives. Then it checks that --watch sees a change.
#
#   tests/page.sh build/hemowind
set -eu
case "$1" in /*) program=$1 ;; *) program=$PWD/$1 ;; esac
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
watcher=
trap 'test -z "$watcher" || kill "$watcher" 2>/dev/null || true; rm -rf "$work" || true' EXIT
cp -R "$here/page/." "$work"
# A real .gitignore here would also hide the files from the repository of Hemowind.
mv "$work/.gitignore.txt" "$work/.gitignore"
mkdir "$work/.git"
mv "$work/expected.css" "$work.css"
cd "$work"

"$program" -i app.css -o dist/app.css --silent
cmp dist/app.css "$work.css"
rm "$work.css"

"$program" -i app.css -o dist/app.css --watch --silent &
watcher=$!
sleep 1
echo '<p class="columns-5">' > src/new.html
tries=0
until grep -q columns-5 dist/app.css; do
  tries=$((tries + 1))
  test "$tries" -lt 20 || { echo "The watch did not see the new file."; exit 1; }
  sleep 0.5
done
echo "The page is the same as with Tailwind CSS, and --watch works."
