#!/usr/bin/env node
/**
 * Solo lectura, sin red: pasa el remates.json actual (+ remates-local-nea.json, el
 * único feed fresco que hay sin red) por las funciones corregidas del scraper y
 * cuenta cuántas filas cambian. No escribe nada: la salida va a stdout.
 *
 *   node scripts/remates-efecto-fixes.mjs [--today=YYYY-MM-DD] > efecto.txt
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyLocalityProvince,
  deduplicateAuctions,
  dropSupersededFeedRows,
  normalizeFirmIdentity,
} from "./scrape-auctions.mjs";

const DATA = resolve(dirname(fileURLToPath(import.meta.url)), "../src/lib/data");
const load = (f) => JSON.parse(readFileSync(resolve(DATA, f), "utf-8"));
const today = (process.argv.find((a) => a.startsWith("--today=")) || "").slice(8)
  || new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

const existing = load("remates.json").map((a) => ({ ...a }));
const original = new Map(load("remates.json").map((a) => [a.id, a]));
const nea = load("remates-local-nea.json").map((a, i) => ({ ...a, id: `nea#${i}` }));
const fmt = (a) => `${a.id} | ${a.date} | ${a.consignatariaSlug} | ${a.location || "(sin lugar)"} | ${a.province}`;
const out = [];
const p = (s = "") => out.push(s);

p(`Efecto de las correcciones del scraper sobre remates.json (sin red, hoy=${today})`);
p(`Entrada: remates.json ${existing.length} filas (${existing.filter((a) => a.date >= today).length} futuras) + remates-local-nea.json ${nea.length} filas`);
p();

// 1) Filas guardadas que el feed re-scrapeado ya no trae en su ventana.
const { kept, dropped } = dropSupersededFeedRows(existing, nea, { today });
p(`1. dropSupersededFeedRows: -${dropped.length} filas guardadas del feed en su ventana (el feed fresco las re-aporta si todavía las trae; ver "neto" abajo)`);
const byHost = {};
for (const a of dropped) byHost[new URL(a.sourceUrl).host] = (byHost[new URL(a.sourceUrl).host] || 0) + 1;
p(`   por feed: ${JSON.stringify(byHost)}`);
p("   (la lista con el destino de cada una va al final: REEMPLAZADA = el feed trae el mismo remate; DESAPARECE = el feed ya no lo trae)");
p();

// 2) Identidad de firma antes del dedup.
const firmChanged = [];
for (const a of [...kept, ...nea]) {
  const before = a.consignatariaSlug;
  normalizeFirmIdentity(a);
  if (a.consignatariaSlug !== before) firmChanged.push(`${a.id} | ${a.date} | ${before} → ${a.consignatariaSlug}`);
}
p(`2. normalizeFirmIdentity: ${firmChanged.length} filas cambian de firma canónica`);
for (const s of firmChanged) p(`   - ${s}`);
p();

// 3) Provincia por localidad (mapa curado + cache, sin georef).
const NEW_MAP = /^(SAN ROQUE|ESQUINA|WASHINGTON)\b/i;
const provNew = [];
const provOld = [];
for (const a of [...kept, ...nea]) {
  const before = `${a.location} / ${a.province}`;
  applyLocalityProvince(a);
  const after = `${a.location} / ${a.province}`;
  if (after !== before) (NEW_MAP.test(a.location) ? provNew : provOld).push(`${a.id} | ${a.date} | ${before} → ${after}`);
}
p(`3. applyLocalityProvince: ${provNew.length} filas cambian por las entradas nuevas del mapa (San Roque, Esquina, Washington)`);
for (const s of provNew) p(`   - ${s}`);
p(`   + ${provOld.length} filas de remates-local-nea.json que ya corregía la regla anterior en cada corrida (Capital Federal, General San Martín): no es efecto de este cambio`);
p();

// 4) Dedup.
const all = [...kept, ...nea];
const merged = deduplicateAuctions(all);
const survivors = new Set(merged.map((a) => a.id));
const collapsedExisting = kept.filter((a) => !survivors.has(a.id));
p(`4. deduplicateAuctions: ${all.length} → ${merged.length} (colapsan ${all.length - merged.length}; ${collapsedExisting.length} de ellas son filas de remates.json)`);
for (const a of collapsedExisting) p(`   - ${fmt(a)}`);
p();

// Destino de las filas descartadas en el paso 1.
const normLoc = (a) => (a.location || "").split(",")[0].trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const slugKey = (s) => (s || "").replace(/-s-a$|-sa$|-s-r-l$|-srl$/, "");
const mergedKeys = new Set(merged.map((a) => `${a.date}|${slugKey(a.consignatariaSlug)}|${normLoc(a)}`));
const destino = (a) => {
  const o = normalizeFirmIdentity({ ...a });
  return mergedKeys.has(`${o.date}|${slugKey(o.consignatariaSlug)}|${normLoc(o)}`) ? "REEMPLAZADA" : "DESAPARECE";
};
const gone = dropped.filter((a) => destino(a) === "DESAPARECE");
p(`Neto del paso 1: ${dropped.length - gone.length} reemplazadas por la fila fresca, ${gone.length} DESAPARECEN (el feed ya no las trae):`);
for (const a of gone) p(`   - ${fmt(a)}`);
p();

// Baseline: el mismo merge con el comportamiento anterior (sin 1, identidad después del dedup).
const baseline = deduplicateAuctions([...load("remates.json"), ...load("remates-local-nea.json")]);
p(`Resultado: ${merged.length} filas (${merged.filter((a) => a.date >= today).length} futuras)`);
p(`Baseline (mismo insumo, merge anterior sin estas reglas): ${baseline.length} filas (${baseline.filter((a) => a.date >= today).length} futuras)`);
p();

// Ids del doc de hallazgos.
const ids = { 1205: "prov", 1267: "prov", 1307: "prov", 1341: "firma", 1347: "firma", 1283: "fecha", 1346: "fecha",
  1321: "fecha", 1264: "fecha", 1233: "fecha", 1282: "fecha", 1377: "fecha", 1330: "dup", 1331: "dup", 1332: "dup",
  1363: "dup", 1366: "dup", 8: "fecha" };
const esquina = existing.filter((a) => /^esquina\b/i.test(a.location || "")).map((a) => a.id);
for (const id of esquina) ids[id] = "prov (Esquina)";
const droppedIds = new Set(dropped.map((a) => a.id));
const collapsedIds = new Set(collapsedExisting.map((a) => a.id));
const byId = new Map([...kept].map((a) => [a.id, a]));
p("Ids del doc:");
for (const [id, kind] of Object.entries(ids)) {
  const n = Number(id);
  const orig = original.get(n);
  let st;
  if (droppedIds.has(n)) st = destino(orig) === "DESAPARECE" ? "DESAPARECE (el feed ya no la trae)" : "REEMPLAZADA por la fila fresca del feed (mismo remate)";
  else if (collapsedIds.has(n)) st = "COLAPSA en el dedup";
  else {
    const a = byId.get(n);
    st = a && (a.province !== orig.province || a.location !== orig.location || a.consignatariaSlug !== orig.consignatariaSlug)
      ? `CAMBIA → ${a.consignatariaSlug} | ${a.location} | ${a.province}` : "sin cambio";
  }
  p(`   ${id} [${kind}] ${orig ? `${orig.date} ${orig.consignatariaSlug} ${orig.location}` : "(no está)"}: ${st}`);
}

console.log(out.join("\n"));
