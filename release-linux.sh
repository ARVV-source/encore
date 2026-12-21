#!/usr/bin/env bash
# Builds the Linux AppImage and uploads it to the GitHub release of the version in package.json
# Usage: ./release-linux.sh   (create the release with the Windows installers first)

# Stop at the first error, at unset variables and at failures inside pipes
set -euo pipefail
# Work from the folder that holds this script (the repo root)
cd "$(dirname "$0")"

# Version from package.json, for example 0.2.0
version=$(node -p "require('./package.json').version")
# Release tag on GitHub, for example v0.2.0
tag="v$version"
# File that electron-builder creates (name set in electron-builder.yml)
name="Encore-$version.AppImage"

# Stop if the GitHub CLI is not logged in
gh auth status >/dev/null 2>&1 || { echo "Log in to GitHub first: gh auth login"; exit 1; }
# Stop if there are uncommitted changes: the AppImage must match the code on GitHub
[ -z "$(git status --porcelain)" ] || { echo "There are uncommitted changes. Commit or discard them first."; exit 1; }
# Stop if the release does not exist yet (checked before the slow build)
gh release view "$tag" >/dev/null 2>&1 || { echo "Release $tag does not exist on GitHub. Create it first."; exit 1; }
# Stop if this AppImage is already in the release
if gh release view "$tag" --json assets -q '.assets[].name' | grep -qx "$name"; then
  # Explain how to replace it on purpose
  echo "$name is already in $tag. To replace it: gh release upload $tag dist/$name --clobber"
  # Exit with an error
  exit 1
# End of the check
fi

# Install the packages from package.json if they are missing
[ -x node_modules/.bin/electron-builder ] || npm install
# Build the AppImage into dist/
npm run build:linux
# Upload it to the release
gh release upload "$tag" "dist/$name"
# Confirm what was done
echo "Uploaded $name to $tag"
