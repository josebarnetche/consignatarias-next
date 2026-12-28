// Precio por categoría del MAG: qué rueda pedir y contra qué medir la variación.

/** "02/12/2026" → "2026-12-02" (null si no es una fecha dd/mm/aaaa). */
const iso = (f) => /^\d{2}\/\d{2}\/\d{4}$/.test(f || "") ? f.split("/").reverse().join("-") : null;

const HORA_CIERRE_ART = 14;

/**
 * Fechas (dd/mm/aaaa, hora argentina) a consultar, de la más nueva a la más vieja.
 * Hoy entra recién después del cierre. Se mira hacia atrás porque una corrida que
 * GitHub saltea o atrasa dejaba esa rueda sin publicar.
 */
export function fechasRueda(ahora = new Date(), diasAtras = 5) {
  const art = new Date(ahora.getTime() - 3 * 3_600_000);
  const desde = art.getUTCHours() >= HORA_CIERRE_ART ? 0 : 1;
  return Array.from({ length: diasAtras + 1 - desde }, (_, i) => {
    const d = new Date(art.getTime() - (i + desde) * 86_400_000);
    return d.toISOString().slice(0, 10).split("-").reverse().join("/");
  });
}

/**
 * Nueva entrada de una categoría con el precio observado de una rueda.
 * - Rueda nueva: la variación se mide contra el último precio publicado.
 * - La misma rueda otra vez (el scraper corre varias veces por día): se conserva el
 *   `prev`, así la variación no cae a un 0 % falso en la segunda corrida.
 * - Una rueda más vieja que la publicada: no se toca nada.
 */
export function entradaObservada(previa, { current, cabezas, date }, source) {
  const p = previa || {};
  const [nueva, vieja] = [iso(date), p.source === source ? iso(p.observedDate) : null];
  if (nueva && vieja && nueva < vieja) return p;
  const base = (nueva && nueva === vieja ? p.prev : p.current) || current;
  return {
    ...p,
    current,
    prev: base,
    change: parseFloat((((current - base) / base) * 100).toFixed(1)),
    source,
    observado: true,
    observedDate: date || null,
    ...(cabezas ? { latestVolume: cabezas } : {}),
  };
}

/**
 * ¿Hubo rueda? Las ruedas traen miles de cabezas (2.004 la más chica de noviembre de
 * 2026); un día sin rueda el MAG informa igual algún ingreso suelto (30 el 03/12) y ese
 * día desaparecían del sitio todas las provincias menos una.
 */
export const esRueda = (cabezas) => cabezas >= 1000;

/**
 * Cabezas vendidas en un tablero por categoría, sin contar la fila «Totales». Con esRueda
 * decide si sus precios se publican: el 23/12/2026 se vendieron 69 novillitos (553 cabezas
 * en total) y el sitio mostró −16,4 %; el 28/12, con 7, +29,3 %.
 */
export const totalCabezas = (filas) =>
  filas.reduce((s, f) => s + (/^totales$/i.test(f.category || "") ? 0 : f.cabezas || 0), 0);

/**
 * Nivel diario (maíz, soja, dólar) con su variación contra el día anterior. El scraper
 * corre varias veces por día: `prev` se mueve solo cuando cambia el día argentino.
 */
export function nivelDiario(previa, current, ahora = new Date()) {
  const p = previa || {};
  const dia = new Date(ahora.getTime() - 3 * 3_600_000).toISOString().slice(0, 10);
  const prev = (p.dia === dia ? p.prev : p.current) || current;
  return { ...p, current, prev, change: parseFloat((((current - prev) / prev) * 100).toFixed(1)), dia };
}
