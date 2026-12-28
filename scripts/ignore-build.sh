#!/bin/bash

# Vercel Ignored Build Step (exit 0 = no construye, exit 1 = construye)
# https://vercel.com/docs/project-configuration/git-settings#ignored-build-step
#
# Prueba: bash scripts/ignore-build.test.sh

echo "Checking if build should be skipped..."

# Get the commit message
COMMIT_MSG=$(git log -1 --pretty=%B)

# Previews: sólo main construye. Una rama construye sólo si el commit pide "[preview]".
# Costo (José, 02/11/2026): en oct-2026 hubo 162 previews de 4-5 min; Build CPU = USD 127 de 152.
if [ -n "$VERCEL_GIT_COMMIT_REF" ] && [ "$VERCEL_GIT_COMMIT_REF" != "main" ] && [[ "$COMMIT_MSG" != *"[preview]"* ]]; then
  echo "🚫 Skipping build: preview de rama $VERCEL_GIT_COMMIT_REF (agregar [preview] al commit para construirla)"
  exit 0
fi

# Skip if commit message contains [skip ci] or [ci skip]
if [[ "$COMMIT_MSG" == *"[skip ci]"* ]] || [[ "$COMMIT_MSG" == *"[ci skip]"* ]]; then
  echo "🚫 Skipping build: commit message contains skip flag"
  exit 0
fi

# Contra qué se compara: el último deploy publicado, no el commit anterior. Así un push
# de varios commits (o uno que quedó sin construir) nunca pierde código porque el último
# commit sea de docs o de datos. Si ese commit no está en el clon (Vercel clona con poca
# profundidad) se lo trae; si no se puede, se compara con HEAD~1, como antes.
BASE=""
PREV="$VERCEL_GIT_PREVIOUS_SHA"
if [ -n "$PREV" ]; then
  if ! git cat-file -e "$PREV^{commit}" 2>/dev/null; then
    git fetch -q --depth=1 "https://github.com/${VERCEL_GIT_REPO_OWNER:-josebarnetche}/${VERCEL_GIT_REPO_SLUG:-consignatarias-next}.git" "$PREV" 2>/dev/null || true
  fi
  git cat-file -e "$PREV^{commit}" 2>/dev/null && BASE="$PREV"
fi
[ -n "$BASE" ] || BASE="HEAD~1"
echo "Comparando $BASE..HEAD"

CHANGED_FILES=$(git diff --name-only "$BASE" HEAD 2>/dev/null || echo "")

if [ -n "$CHANGED_FILES" ]; then
  # Skip when the diff is only docs (markdown, README, LICENSE, /docs/**), internal
  # reports (reports/** — the GSC CSVs the bots commit daily, not part of the site)
  # or workflow files (.github/**).
  PENDIENTES=$(echo "$CHANGED_FILES" | grep -v -E '\.(md|txt)$|^docs/|^reports/|^\.github/|^README|^CHANGELOG|^LICENSE' || true)

  if [ -z "$PENDIENTES" ]; then
    echo "🚫 Skipping build: only docs, reports or workflow files changed"
    exit 0
  fi

  # Datos que esperan (José, 28/12/2026): los bots disparaban unos 8 builds por día. Estos
  # archivos no construyen solos; salen con el próximo build, que siempre lleva todo.
  # Cualquier otro JSON de src/lib/data/ (precios, banda VR, SENASA…) construye enseguida.
  # El piso diario lo dan market-prices.json y last-build-trigger.json (scrape-auctions.yml).
  D='^src/lib/data/'
  PENDIENTES=$(echo "$PENDIENTES" | grep -v -E "${D}(remates-local-nea|demanda-fichas|precios-internacionales|lotes-dcac|lotes-matches)\.json$" || true)

  if [ -z "$PENDIENTES" ]; then
    echo "🚫 Skipping build: datos que esperan al próximo build"
    exit 0
  fi

  # Las corridas de respaldo del scraper retocan remates sin precios nuevos: esperan al
  # build de la noche. Lo que carga una firma desde su panel construye siempre.
  RESTO=$(echo "$PENDIENTES" | grep -v -E "${D}(remates|youtube-channels)\.json$" || true)
  if [ -z "$RESTO" ] && [[ "$COMMIT_MSG" == "data: "* ]] && [[ "$COMMIT_MSG" != *"cargados por las firmas"* ]] \
    && ! git log --format=%s "$BASE..HEAD" 2>/dev/null | grep -q "cargados por las firmas"; then
    echo "🚫 Skipping build: remates de una corrida de respaldo, sin precios nuevos"
    exit 0
  fi
fi

echo "✅ Proceeding with build"
exit 1
