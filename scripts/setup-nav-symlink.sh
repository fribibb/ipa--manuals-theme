#!/bin/sh
# Sets up templates/_includes/nav for whichever environment this runs on.
#
# On the real server, /mnt/drupal/nav is a mount kept fresh by an Azure
# Function App with per-manual HTML nav fragments (menu_design.html,
# menu_patent.html, etc.), included directly by the page--*.html.twig
# templates. This script links to the mount when present. If a mounted menu
# is unavailable (local dev, CI, or a missing file), the templates use the
# static snapshot in nav-fallback/ (committed to Git).
#
# templates/_includes/nav is gitignored on purpose. See the theme README.
# Run this script again any time you need to (re)create the symlink.
set -e

THEME_DIR=$(cd "$(dirname "$0")/.." && pwd)
NAV_LINK="$THEME_DIR/templates/_includes/nav"
NAV_TARGET="/mnt/drupal/nav"

if [ -L "$NAV_LINK" ]; then
  # Replace the link, even if broken, without touching its target's contents.
  rm "$NAV_LINK"
elif [ -e "$NAV_LINK" ]; then
  # A real file or directory may contain content this script must not delete.
  echo "Refusing to replace $NAV_LINK: move the existing file or directory first." >&2
  exit 1
fi

if [ -d "$NAV_TARGET" ]; then
  # The absolute target is a system-wide mount and works wherever the repo
  # happens to be checked out.
  ln -s "$NAV_TARGET" "$NAV_LINK"
  echo "templates/_includes/nav -> $NAV_TARGET"
else
  echo "No $NAV_TARGET mount found. Manual pages will use available menu snapshots."
fi
