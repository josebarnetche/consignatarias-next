import { describe, it, expect } from "vitest";
import { applyLocalityProvince, correctProvince, venueFixOf } from "./scrape-auctions.mjs";

describe("sedes de Palermo (CABA) que llegaban con provincia equivocada", () => {
  it("Canal Rural con la dirección completa no es Catamarca (id 1269, 03-12-2026)", () => {
    const a = { location: "Canal Rural - Honduras 5952 Palermo, CATAMARCA", province: "CATAMARCA" };
    correctProvince(a);
    expect(a.province).toBe("CAPITAL FEDERAL");
    expect(a.location).toBe("Canal Rural, Palermo");
  });

  it("sigue corrigiendo PALERMO a secas (CACG, state_id 2)", () => {
    const a = { location: "PALERMO, CATAMARCA", province: "CATAMARCA" };
    correctProvince(a);
    expect(a).toEqual({ location: "La Rural, Palermo", province: "CAPITAL FEDERAL" });
  });

  it("el paso que corre en producción (enrichProvinces) también la corrige", () => {
    const a = { location: "Canal Rural - Honduras 5952 Palermo, CATAMARCA", province: "CATAMARCA" };
    applyLocalityProvince(a);
    expect(a).toEqual({ location: "Canal Rural, Palermo", province: "CAPITAL FEDERAL" });
    const b = { location: "PALERMO, CATAMARCA", province: "CATAMARCA" };
    applyLocalityProvince(b);
    expect(b).toEqual({ location: "La Rural, Palermo", province: "CAPITAL FEDERAL" });
  });

  it("no toca localidades que no son sedes", () => {
    expect(venueFixOf("DURAZNO")).toBeNull();
    expect(venueFixOf("RURAL DE MERCEDES")).toBeNull();
    const a = { location: "MERCEDES, CORRIENTES", province: "CORRIENTES" };
    correctProvince(a);
    expect(a.province).toBe("CORRIENTES");
  });
});
