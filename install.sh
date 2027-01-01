#!/bin/sh
# Installs Hemowind on macOS or Linux.
#
#   curl -fsSL https://raw.githubusercontent.com/celljuke/hemowind/main/install.sh | sh
#
# HEMOWIND_VERSION picks a version, such as 0.1.0. HEMOWIND_DIR picks the folder, which is
# ~/.local/bin by default. HEMOWIND_FROM picks another place to download from.
set -eu

stop() { echo "hemowind: $*" >&2; exit 1; }

main() {
  case "$(uname -s)-$(uname -m)" in
    Darwin-arm64) name=macos-arm64 ;;
    Darwin-x86_64) name=macos-x64 ;;
    Linux-x86_64) name=linux-x64 ;;
    Linux-aarch64 | Linux-arm64) name=linux-arm64 ;;
    *) stop "There is no program for $(uname -s) on $(uname -m)." ;;
  esac

  releases=https://github.com/celljuke/hemowind/releases
  if [ -n "${HEMOWIND_FROM:-}" ]; then from=$HEMOWIND_FROM
  elif [ -n "${HEMOWIND_VERSION:-}" ]; then from=$releases/download/v$HEMOWIND_VERSION
  else from=$releases/latest/download
  fi
  folder=${HEMOWIND_DIR:-$HOME/.local/bin}

  work=$(mktemp -d)
  trap 'rm -rf "$work"' EXIT
  file=hemowind-$name.tar.gz
  download "$from/$file" "$work/$file"
  download "$from/SHA256SUMS.txt" "$work/SHA256SUMS.txt"

  want=$(awk -v file="$file" '$2 == file { print $1 }' "$work/SHA256SUMS.txt")
  if command -v sha256sum >/dev/null; then got=$(sha256sum "$work/$file"); else got=$(shasum -a 256 "$work/$file"); fi
  [ -n "$want" ] && [ "$want" = "${got%% *}" ] || stop "The download is damaged: its checksum is wrong."

  tar -xzf "$work/$file" -C "$work"
  mkdir -p "$folder"
  # Moving a new file into place also works while the old program runs.
  cp "$work/hemowind-$name/hemowind" "$folder/.hemowind-new"
  chmod 755 "$folder/.hemowind-new"
  mv -f "$folder/.hemowind-new" "$folder/hemowind"

  version=$("$folder/hemowind" --version) || stop "The program does not run on this system."
  echo "Installed in $folder: $version."
  case ":$PATH:" in
    *":$folder:"*) ;;
    *) echo "Add $folder to your PATH to run it as hemowind." ;;
  esac
}

download() {
  if command -v curl >/dev/null; then curl -fsSL "$1" -o "$2" || stop "Could not download $1."
  elif command -v wget >/dev/null; then wget -q "$1" -O "$2" || stop "Could not download $1."
  else stop "This needs curl or wget."
  fi
}

# Runs only when the whole script has arrived.
main
