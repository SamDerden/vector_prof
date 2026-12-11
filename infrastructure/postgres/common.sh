#!/usr/bin/env bash

set -euo pipefail
umask 077

die() { printf '%s\n' "$*" >&2; exit 1; }

pg_connection() {
  printf 'service=%s' "$PGSERVICE"
  if [[ $VECTOR_BACKUP_SCOPE == production ]]; then
    printf ' sslmode=verify-full'
  fi
}

pg_query() {
  psql --dbname="$(pg_connection)" -X -w -qAt -v ON_ERROR_STOP=1 "$@"
}

require_pg_service() {
  [[ ${PGSERVICE:-} =~ ^[a-zA-Z0-9_-]+$ && -f ${PGSERVICEFILE:-} ]] || die 'Set PGSERVICE and PGSERVICEFILE for the selected database.'
  [[ -z ${PGPASSWORD:-} ]] || die 'Use a private passfile, not PGPASSWORD.'
  if [[ ${VECTOR_BACKUP_SCOPE:-} != synthetic ]]; then
    [[ ${PGSSLMODE:-} == verify-full ]] || die 'Production backup and restore require PGSSLMODE=verify-full.'
    [[ $(pg_query -c 'SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()') == t ]] || die 'Verified TLS connection required.'
  fi
}

pg_major() {
  local version
  version=$(pg_query -c 'SHOW server_version_num')
  printf '%s\n' "$((version / 10000))"
}

require_client_major() {
  local client=$1 major=$2 version
  version=$("$client" --version)
  [[ $version =~ \)\ $major(\.|\ ) ]] || die "$client must match PostgreSQL major $major."
}
