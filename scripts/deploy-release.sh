#!/usr/bin/env bash

set -Eeuo pipefail

release_id="${1:-}"
archive_path="${2:-}"
deploy_root='/var/www/hanzi-writer'
releases_root='/var/www/hanzi-writer/releases'

if [[ ${#release_id} -ne 40 || "$release_id" == *[!0-9a-f]* ]]; then
  echo 'Release ID must be a 40-character lowercase Git SHA.' >&2
  exit 2
fi

expected_archive="/tmp/hanzi-writer-$release_id.tar.gz"
if [[ "$archive_path" != "$expected_archive" || ! -f "$archive_path" ]]; then
  echo 'Release archive path is invalid or missing.' >&2
  exit 2
fi

release_path="$releases_root/$release_id"
incoming_path="$releases_root/.incoming-$release_id-$$"

cleanup() {
  rm -rf -- "$incoming_path"
  rm -f -- "$archive_path"
}
trap cleanup EXIT

mkdir -p "$incoming_path"
tar -xzf "$archive_path" -C "$incoming_path" --no-same-owner --no-same-permissions

if [[ ! -f "$incoming_path/index.html" ]]; then
  echo 'Release archive does not contain index.html.' >&2
  exit 3
fi

if [[ ! -d "$release_path" ]]; then
  mv -- "$incoming_path" "$release_path"
fi

ln -sfn "$release_path" "$deploy_root/current.next"
mv -Tf "$deploy_root/current.next" "$deploy_root/current"

echo "Activated release $release_id"
