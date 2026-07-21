#!/usr/bin/env bash
# Regenerates the single, Supabase-CLI-deployable migration file from the
# functionally-split source files in this folder.
#
# Why this exists: Supabase CLI applies whatever flat .sql files it finds
# directly inside supabase/migrations/ (it does not look inside
# subfolders), so the split files here in supabase/schema/ are the
# human-maintained source of truth, and supabase/migrations/0001_init.sql
# is a generated build artifact. Edit the files in a numbered
# `NNNN_initial_schema/` folder, then re-run this script — never hand-edit
# the generated migration file directly.
#
# Usage: ./build.sh [schema-folder-name]   (defaults to 0001_initial_schema)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCHEMA_NAME="${1:-0001_initial_schema}"
SCHEMA_DIR="$SCRIPT_DIR/$SCHEMA_NAME"
OUT_FILE="$SCRIPT_DIR/../migrations/${SCHEMA_NAME/_initial_schema/_init}.sql"

if [ ! -d "$SCHEMA_DIR" ]; then
  echo "No such schema folder: $SCHEMA_DIR" >&2
  exit 1
fi

{
  echo "-- ============================================================================"
  echo "-- EventIQ — Supabase schema (v2)"
  echo "-- GENERATED FILE — do not hand-edit. Source of truth lives in:"
  echo "--   supabase/schema/${SCHEMA_NAME}/*.sql"
  echo "-- Regenerate with: supabase/schema/build.sh ${SCHEMA_NAME}"
  echo "-- ============================================================================"
  echo
  for f in "$SCHEMA_DIR"/*.sql; do
    echo "-- ---- source: schema/${SCHEMA_NAME}/$(basename "$f") ----"
    cat "$f"
    echo
  done
} > "$OUT_FILE"

echo "Wrote $OUT_FILE"
