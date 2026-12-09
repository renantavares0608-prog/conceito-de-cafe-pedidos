#!/bin/bash
# Conceito de Café — roda um comando Prisma com os engines baixados localmente.
# Por quê: neste ambiente o downloader do Prisma falha com ECONNRESET
# (Node fetch através do proxy), enquanto o curl funciona. Os três binários
# foram baixados uma vez com curl (ver VERIFICATION.md) e apontados aqui.
# Uso: ./scripts/with-prisma-env.sh prisma validate
set -euo pipefail
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENGINE_HASH="605197351a3c8bdd595af2d2a9bc3025bca48ea2"
ENGINE_CACHE="$HOME/.cache/prisma/master/${ENGINE_HASH}/debian-openssl-3.0.x"
export PRISMA_SCHEMA_ENGINE_BINARY="${ENGINE_CACHE}/schema-engine"
export PRISMA_QUERY_ENGINE_BINARY="${ENGINE_CACHE}/query-engine"
export PRISMA_QUERY_ENGINE_LIBRARY="${REPO_DIR}/node_modules/@prisma/engines/libquery_engine-debian-openssl-3.0.x.so.node"
exec "$@"
