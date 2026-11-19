import { describe, it, expect } from "vitest";
import { mapCacgRow, normalizeVenue, normalizeFirmWebsite } from "./scrape-auctions.mjs";

// Fila armada a mano con la forma de `dataset.rows` de https://cacg.org.ar/iapi/auctions.
// Sin red.
const row = {
  id: "9999",
  auction_title: "Remate de Invernada",
  company_name: "Ejemplo Hacienda SA",
  auction_date: "2026-12-05",
  auction_time: "14:00:00",
  auction_mode: "",
  auction_heads: "1200",
  auction_notes: "Terneros y vaquillonas",
  auction_breed: "Angus",
  auction_destination: "",
  auction_is_disabled: "0",
  building_name: "  Predio Ferial Travaglia  ",
  city_name: "Ayacucho",
  state_id: "1",
  state_name: "Buenos Aires",
  www: "www.ejemplohacienda.com.ar",
  live_link: "",
};

describe("mapCacgRow", () => {
  it("agrega venue y firmWebsite sin tocar el resto de los campos", () => {
    const a = mapCacgRow(row);
    expect(a.venue).toBe("Predio Ferial Travaglia");
    expect(a.firmWebsite).toBe("https://www.ejemplohacienda.com.ar/");
    // Campos existentes, iguales que antes del cambio.
    expect(a.title).toBe("Remate de Invernada");
    expect(a.consignatariaName).toBe("Ejemplo Hacienda SA");
    expect(a.date).toBe("2026-12-05");
    expect(a.time).toBe("14:00");
    expect(a.location.startsWith("Ayacucho, ")).toBe(true);
    expect(a.estimatedHeads).toBe(1200);
    expect(a.sourceUrl).toBe("www.ejemplohacienda.com.ar"); // sin normalizar, como siempre
    expect(a.liveLink).toBeNull();
  });

  it("deja null cuando building_name y www vienen vacíos", () => {
    const a = mapCacgRow({ ...row, building_name: "   ", www: "" });
    expect(a.venue).toBeNull();
    expect(a.firmWebsite).toBeNull();
    expect(a.sourceUrl).toBe("https://cacg.org.ar/remates");
  });

  it("mantiene el orden de claves previo y agrega las nuevas al final", () => {
    expect(Object.keys(mapCacgRow(row))).toEqual([
      "title", "consignatariaName", "consignatariaSlug", "date", "time", "location",
      "province", "type", "mainCategory", "estimatedHeads", "description", "youtubeUrl",
      "catalogUrl", "source", "sourceUrl", "liveLink", "venue", "firmWebsite",
    ]);
  });
});

describe("normalizeVenue", () => {
  it.each([
    ["Sociedad Rural", "Sociedad Rural"],
    ["  Rural  de   Saladillo ", "Rural de Saladillo"],
    ["", null],
    ["   ", null],
    [null, null],
    [undefined, null],
  ])("%j → %j", (input, out) => expect(normalizeVenue(input)).toBe(out));
});

describe("normalizeFirmWebsite", () => {
  it.each([
    ["www.afascl.com", "https://www.afascl.com/"],
    ["www.umcsa.net/", "https://www.umcsa.net/"],
    ["ganaderosdeceres.com.ar", "https://ganaderosdeceres.com.ar/"],
    ["http://www.vicar.com.ar", "https://www.vicar.com.ar/"],
    ["https://pkf.com.ar/", "https://pkf.com.ar/"],
    ["//www.hre.com.ar", "https://www.hre.com.ar/"],
    ["www.facebook.com/TravagliayCiaSA/", "https://www.facebook.com/TravagliayCiaSA/"],
    ["", null],
    ["   ", null],
    [null, null],
    ["-", null],
    ["n/a", null],
    ["no tiene", null],
    ["localhost", null],
    ["mailto:info@firma.com.ar", null],
    ["ftp://firma.com.ar", null],
  ])("%j → %j", (input, out) => expect(normalizeFirmWebsite(input)).toBe(out));
});
