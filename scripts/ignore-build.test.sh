#!/bin/bash
# Prueba scripts/ignore-build.sh en un repo temporal. Uso: bash scripts/ignore-build.test.sh
S="$(cd "$(dirname "$0")" && pwd)/ignore-build.sh"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cd "$T" && git init -q -b main && git config user.email t@t && git config user.name t && git config core.hooksPath /dev/null
D=src/lib/data; mkdir -p $D docs src/app; N=0; F=0
c() { local m="$1"; shift; for f in "$@"; do N=$((N+1)); echo $N > "$f"; done; git add -A; git commit -qm "$m"; }
t() { # esperado(skip|build) nombre
  VERCEL_GIT_COMMIT_REF=${REF:-main} VERCEL_GIT_PREVIOUS_SHA=$P bash "$S" >/dev/null 2>&1; local r=$?
  local got=build; [ $r -eq 0 ] && got=skip
  if [ "$got" = "$1" ]; then echo "ok   $2"; else echo "MAL  $2 (esperaba $1, dio $got)"; F=1; fi; }
base() { P=$(git rev-parse HEAD); }
c inicio a.ts; base
c "data: demanda por ficha (30 d)" $D/demanda-fichas.json; t skip "demanda por ficha espera"
c "data: precios internacionales" $D/precios-internacionales.json; t skip "acumulado de datos que esperan"
c "data: update auctions (1)" $D/remates.json $D/lotes-dcac.json; t skip "remates de respaldo esperan"
c "data: update auctions (1)" $D/remates.json $D/market-prices.json; t build "precios construyen"
c "data: demanda por ficha (30 d)" $D/demanda-fichas.json; t build "precios sin publicar no se pierden"
base; c "data: remates cargados por las firmas" $D/remates.json; t build "remate de una firma construye"
c "data: update auctions (1)" $D/remates.json; t build "remate de firma pendiente no se pierde"
base; c "data: recompute VR bands" $D/vr-bandas.json; t build "banda VR construye"
base; c "data: update auctions" $D/last-build-trigger.json; t build "refresco diario construye"
base; c "feat: algo" src/app/p.tsx; c "docs: nota" docs/n.md; t build "código seguido de docs construye"
base; c "docs: nota" docs/n.md; t skip "solo docs"
base; c "fix: remate" $D/remates.json; t build "corrección a mano de remates construye"
P=""; t build "sin deploy previo compara con HEAD~1"
c "docs: nota" docs/n.md; t skip "sin deploy previo, solo docs"
P=0000000000000000000000000000000000000001; c "feat: x" src/app/p.tsx; t build "deploy previo inaccesible"
base; c "feat: rama" src/app/p.tsx; REF=dev t skip "rama sin [preview]"
exit $F
