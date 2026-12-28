# Infraestructura y builds (2026-12-28)

Resumen de una conversación con José. Distingue lo decidido de lo propuesto.

## Decidido

- **Seguimos en Vercel + Supabase.** Se compararon con Cloudflare + Neon y con una VPS con Postgres. Para el tráfico actual, migrar no se justifica; se prioriza menos mantenimiento.
- **Commits locales, push solo cuando José dice "subilo"** (regla en `CLAUDE.md`).

## Medido en el repo (15 al 28-12-2026)

Commits en `main` que pasan el filtro de `scripts/ignore-build.sh`, es decir, que pueden disparar un build:

| Origen | Commits |
|---|---|
| Datos automáticos | 109 (unos 8 por día) |
| — remates y precios (`scrape-auctions`) | 52 |
| — fetch local NEA | 20 |
| — demanda por ficha | 14 |
| — precios internacionales | 12 |
| — bandas VR | 8 |
| — SENASA y faena | 3 |
| Código | 53 |

Es un conteo de commits, no de builds: varios commits en un mismo push cuentan como un build. Aun así, la mayor parte viene de los datos y no de programar.

## Propuesto, sin decidir

1. **Agrupar los datos**: que demanda por ficha, precios internacionales y fetch NEA no disparen build propio y salgan con el siguiente de remates. Es el cambio más chico.
2. **Remates en Supabase**: que el scraper escriba en la base y el sitio lea de ahí, sin commit ni build. Es más grande: decenas de archivos importan `src/lib/data/remates.json` directo.
3. **`ignore-build.sh`**: comparar contra `VERCEL_GIT_PREVIOUS_SHA` en lugar de `HEAD~1`, para no saltear código cuando el último commit de un push es solo documentación.
4. **Probar Cloudflare en paralelo**, empezando por el servidor MCP, sin tocar la plataforma principal.
