#!/bin/sh
# Sets up templates/_includes/nav for whichever environment this runs on.
#
# On the real server, /mnt/drupal/nav is a mount kept fresh by an Azure
# Function App with per-manual HTML nav fragments (menu_design.html,
# menu_patent.html, etc.), included directly by the page--*.html.twig
# templates. That path doesn't exist anywhere else (local dev, CI), so
# this script links to it when present and falls back to the static
# snapshot in nav-fallback/ (committed to git) otherwise.
#
# templates/_includes/nav is gitignored on purpose — see the theme
# README. Run this script again any time you need to (re)create it;
# nothing else manages this path.
set -e

SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd)
THEME_DIR=$(cd "$SCRIPT_DIR/.." && pwd)
NAV_LINK="$THEME_DIR/templates/_includes/nav"
NAV_TARGET="/mnt/drupal/nav"

if [ -e "$NAV_LINK" ] || [ -L "$NAV_LINK" ]; then
  rm -rf "$NAV_LINK"
fi

if [ -d "$NAV_TARGET" ]; then
  # Absolute on purpose: a real, system-wide mount point, unrelated to
  # wherever this repo happens to be checked out.
  ln -s "$NAV_TARGET" "$NAV_LINK"
  echo "templates/_includes/nav -> $NAV_TARGET"
else
  # Relative on purpose: this repo (and this symlink) may be bind-mounted
  # into a container at a different absolute path than on the host, so an
  # absolute target here would be dead from inside the container even
  # though it resolves fine on the host. nav-fallback is a sibling of
  # nav within this same directory, so no "../" here.
  ln -s "nav-fallback" "$NAV_LINK"
  echo "No $NAV_TARGET mount found."
  echo "templates/_includes/nav -> nav-fallback/ (static snapshot, local dev only)"
fi
