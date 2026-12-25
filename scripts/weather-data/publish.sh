#!/usr/bin/env bash
# Force-pushes a folder with weather files as the only commit of the "data" branch.
# Usage: publish.sh <folder> <git remote>
set -euo pipefail
cd "$1"

if [[ ! -f manifest.json ]]; then
  echo "No weather files in $PWD: manifest.json is missing" >&2
  exit 1
fi

# Keeps Vercel from building the site when only the data changes.
echo '{ "git": { "deploymentEnabled": false } }' > vercel.json

# The commit is built in a temporary repository, so one that exists in the folder is never touched.
GIT_DIR=$(mktemp -d)
export GIT_DIR GIT_WORK_TREE=$PWD
trap 'rm -rf "$GIT_DIR"' EXIT

git init --quiet --initial-branch=data
git add .
git -c user.name="github-actions[bot]" \
    -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit --quiet --message "chore(data): update weather data"
git push --quiet --force "$2" data
