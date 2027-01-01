#!/bin/sh
# Builds Hemowind for one system and packs it with its licenses. The release workflow runs this.
#
#   tools/package.sh NAME TARGET CPU
#   tools/package.sh linux-x64 x86_64-unknown-linux-musl x86-64
#
# Writes dist/hemowind-NAME.tar.gz, or a .zip for Windows, and leaves the program in dist/hemowind-NAME.
# CPU is the oldest processor that the program must run on. Without it, Blood needs AVX2 on x64.
set -eu
name=$1 target=$2 cpu=$3
cd "$(dirname "$0")/.."
folder=dist/hemowind-$name
case "$name" in windows-*) program=hemowind.exe ;; *) program=hemowind ;; esac

rm -rf "$folder"
mkdir -p "$folder/licenses"
BLOOD_CPU=$cpu blood build hemowind.cli.main --target "$target" -o "$folder/$program"

# The program holds parts of Tailwind CSS, of Blood's standard library and, on Linux, of musl.
cp LICENSE "$folder/LICENSE"
cp core/LICENSE-tailwindcss "$folder/licenses/tailwindcss.txt"
blood=${BLOOD_LICENSES:-$HOME/.blood/default}
cp "$blood/LICENSE" "$folder/licenses/blood.txt"
cp "$blood/THIRD-PARTY-NOTICES.md" "$folder/licenses/blood-third-party.md"
cp "$blood/UNICODE-LICENSE.txt" "$folder/licenses/unicode.txt"
case "$name" in linux-*) cp /usr/share/doc/musl/copyright "$folder/licenses/musl.txt" ;; esac

cd dist
case "$name" in
  windows-*) 7z a -bso0 "hemowind-$name.zip" "hemowind-$name" ;;
  *) tar -czf "hemowind-$name.tar.gz" "hemowind-$name" ;;
esac
