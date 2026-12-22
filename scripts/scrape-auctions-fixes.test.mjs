import { describe, it, expect } from "vitest";
import {
  applyLocalityProvince,
  deduplicateAuctions,
  dropSupersededFeedRows,
  feedHostOf,
  mapCacgRow,
  normalizeFirmIdentity,
  parseColomboHtml,
} from "./scrape-auctions.mjs";

// Correcciones del doc remates-enriq-hallazgos-2026-11-19. Todo sin red.

const ES = "https://www.entresurcosycorrales.com";
const row = (o) => ({
  title: "Remate",
  consignatariaName: "Firma",
  consignatariaSlug: "firma",
  date: "2026-12-01",
  time: null,
  location: "Olavarría, Buenos Aires",
  province: "BUENOS AIRES",
  sourceUrl: ES,
  ...o,
});

describe("provincia por localidad (San Roque, Esquina, Washington)", () => {
  it("San Roque es Corrientes aunque el feed diga San Luis (id 1205)", () => {
    const a = applyLocalityProvince(row({ location: "SAN ROQUE, SAN LUIS", province: "SAN LUIS" }));
    expect(a.province).toBe("CORRIENTES");
    expect(a.location).toBe("SAN ROQUE, CORRIENTES");
  });

  it("Esquina es Corrientes, no Córdoba", () => {
    const a = applyLocalityProvince(row({ location: "ESQUINA, CORDOBA", province: "CORDOBA" }));
    expect(a.province).toBe("CORRIENTES");
    expect(a.location).toBe("ESQUINA, CORRIENTES");
  });

  it("Washington es Córdoba (id 1267, Darwash)", () => {
    const a = applyLocalityProvince(row({ location: "WASHINGTON, BUENOS AIRES", province: "BUENOS AIRES" }));
    expect(a.province).toBe("CORDOBA");
    expect(a.location).toBe("WASHINGTON, CORDOBA");
  });

  it("mapCacgRow ya sale con la provincia correcta para Washington", () => {
    const a = mapCacgRow({
      id: "1", auction_title: "Gordo", company_name: "DARWASH S.A.", auction_date: "2026-11-25",
      auction_time: "", city_name: "WASHINGTON", state_id: "1", state_name: "Buenos Aires", www: "",
    });
    expect(a.province).toBe("CORDOBA");
    expect(a.location).toBe("WASHINGTON, CORDOBA");
  });
});

describe("normalizeFirmIdentity", () => {
  it("saca el dígito-artefacto del logo y reslugifica", () => {
    const a = normalizeFirmIdentity(row({ consignatariaName: "Fontana2", consignatariaSlug: "fontana2" }));
    expect(a.consignatariaName).toBe("Fontana");
    expect(a.consignatariaSlug).toBe("fontana");
  });

  it("no toca números separados", () => {
    const a = normalizeFirmIdentity(row({ consignatariaName: "Ferias 25 de Mayo", consignatariaSlug: "ferias-25-de-mayo" }));
    expect(a.consignatariaSlug).toBe("ferias-25-de-mayo");
  });

  it("aplica el alias sobre el slug crudo y sobre el limpio", () => {
    expect(normalizeFirmIdentity(row({ consignatariaName: "Colombo Y Maliagno2", consignatariaSlug: "colombo-y-maliagno2" })).consignatariaSlug)
      .toBe("colombo-y-magliano");
    const cyg = normalizeFirmIdentity(row({ consignatariaName: "Cyg N Hacienda2", consignatariaSlug: "cyg-n-hacienda2" }));
    expect(cyg.consignatariaSlug).toBe("campos-y-ganados");
    expect(cyg.consignatariaName).toBe("Campos y Ganados");
  });

  it("con la identidad normalizada antes, el dedup colapsa Fontana/Fontana2 (1363/1366)", () => {
    const rows = [
      row({ consignatariaName: "Fontana", consignatariaSlug: "fontana", date: "2026-12-11", location: "Balcarce, Buenos Aires" }),
      row({ consignatariaName: "Fontana2", consignatariaSlug: "fontana2", date: "2026-12-11", location: "Balcarce, Buenos Aires", estimatedHeads: 980 }),
    ].map(normalizeFirmIdentity);
    const out = deduplicateAuctions(rows);
    expect(out).toHaveLength(1);
    expect(out[0].estimatedHeads).toBe(980);
  });

  it("Campos y Ganados / Cyg N Hacienda / Cyg N Hacienda2 el mismo día y lugar son uno (1330/1331/1332)", () => {
    const base = { date: "2026-12-03", location: "Capital Federal, Capital Federal" };
    const rows = [
      row({ ...base, consignatariaName: "Campos y Ganados", consignatariaSlug: "campos-y-ganados" }),
      row({ ...base, consignatariaName: "Cyg N Hacienda", consignatariaSlug: "cyg-n-hacienda" }),
      row({ ...base, consignatariaName: "Cyg N Hacienda2", consignatariaSlug: "cyg-n-hacienda2" }),
    ].map(normalizeFirmIdentity);
    expect(deduplicateAuctions(rows)).toHaveLength(1);
  });
});

describe("dropSupersededFeedRows", () => {
  const today = "2026-11-19";
  const fresh = Array.from({ length: 12 }, (_, i) =>
    row({ date: `2026-11-${String(20 + i).padStart(2, "0")}`, consignatariaSlug: `f${i}` }));

  it("descarta filas guardadas del feed en su ventana y conserva la historia", () => {
    const existing = [
      row({ date: "2026-11-26", consignatariaSlug: "martin-y-alonso" }), // stale (1283)
      row({ date: "2026-11-10", consignatariaSlug: "martin-y-alonso" }), // pasado → historia
      row({ date: "2026-12-01", sourceUrl: "https://cacg.org.ar/remates" }), // otro host
      row({ date: "2026-12-01", sourceUrl: "" }), // curado manual sin fuente
    ];
    const { kept, dropped } = dropSupersededFeedRows(existing, fresh, { today });
    expect(dropped.map((a) => a.date)).toEqual(["2026-11-26"]);
    expect(kept).toHaveLength(3);
  });

  it("conserva las filas de hoy aunque el feed ya no las liste", () => {
    const todayFresh = [row({ date: today }), ...fresh];
    const { dropped } = dropSupersededFeedRows([row({ date: today, consignatariaSlug: "x" })], todayFresh, { today });
    expect(dropped).toHaveLength(0);
  });

  it("no toca nada si el feed vino casi vacío (fetch caído)", () => {
    const existing = [row({ date: "2026-11-26" })];
    const { dropped } = dropSupersededFeedRows(existing, fresh.slice(0, 3), { today });
    expect(dropped).toHaveLength(0);
  });

  it("el piso es la fecha mínima del feed cuando es posterior a hoy", () => {
    const existing = [row({ date: "2026-11-20" }), row({ date: "2026-11-25" })];
    const later = fresh.map((a) => ({ ...a, date: a.date.replace("2026-11", "2026-12") }));
    const { dropped } = dropSupersededFeedRows(existing, later, { today });
    expect(dropped).toHaveLength(0);
  });

  it("una cartelera ya pasada no borra remates futuros", () => {
    const vieja = Array.from({ length: 20 }, (_, i) => row({ date: "2026-11-1" + (i % 9), consignatariaSlug: `v${i}` }));
    const { dropped } = dropSupersededFeedRows([row({ date: "2027-12-04" })], vieja, { today });
    expect(dropped).toHaveLength(0);
  });

  it("no borra más allá de la última fecha del feed ni cuenta filas repetidas", () => {
    expect(dropSupersededFeedRows([row({ date: "2027-02-10" })], fresh, { today }).dropped).toHaveLength(0);
    const repetidas = [...fresh.slice(0, 5), ...fresh.slice(0, 5)];
    expect(dropSupersededFeedRows([row({ date: "2026-11-22" })], repetidas, { today }).dropped).toHaveLength(0);
  });

  it("feedHostOf normaliza esquema y path", () => {
    expect(feedHostOf({ sourceUrl: "https://www.entresurcosycorrales.com" })).toBe("www.entresurcosycorrales.com");
    expect(feedHostOf({ sourceUrl: "www.umcsa.net/" })).toBe("www.umcsa.net");
    expect(feedHostOf({})).toBe("");
  });
});

describe("parseColomboHtml", () => {
  const ev = (d, m, title, loc) =>
    `<div><span class="day">${d}</span><span class="month_${m}_ar"></span><span class="year">2026</span>` +
    `<h3 class="event-title">${title}</h3>${loc ? `<p class="event-location">${loc}</p>` : ""}</div>`;

  it("usa el lugar cuando las listas están alineadas", () => {
    const out = parseColomboHtml(ev("27", "11", "Remate", "Hotel Colón, Santa Fe") + ev("02", "12", "Otro", "Rosario"));
    expect(out.map((a) => [a.date, a.location, a.province])).toEqual([
      ["2026-11-27", "Hotel Colón, Santa Fe", "SANTA FE"],
      ["2026-12-02", "Rosario", "SANTA FE"],
    ]);
  });

  it("no inventa 'Buenos Aires' si falta un lugar, y conserva el de los demás", () => {
    const out = parseColomboHtml(ev("27", "11", "Remate", null) + ev("02", "12", "Otro", "Rosario"));
    expect(out.map((a) => [a.location, a.province])).toEqual([["", null], ["Rosario", "SANTA FE"]]);
  });

  it("dos remates del mismo día con sedes distintas no se funden", () => {
    const out = parseColomboHtml(ev("27", "11", "Uno", "Hotel Colón, Santa Fe") + ev("27", "11", "Dos", "Rosario"));
    expect(deduplicateAuctions(out)).toHaveLength(2);
  });
});
