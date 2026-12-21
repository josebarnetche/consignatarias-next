import { describe, it, expect } from "vitest";
import { mapRosganFeria, mapRosganPropio } from "./nea.mjs";

// Filas con la forma real de rosgan.app (relevadas el 21-12-2026).
const feria = {
  fecha: "2026-12-28",
  fecha_remate: "2026-12-28T14:00:00-03:00",
  hora_remate: "14:00",
  nombre_cuenta: "Etchevehere Rural S.R.L.",
  nombre_remate: "Feria Federal",
  nombre_tipo: "Feria",
  provincia: "Entre Ríos",
  localidad: "Federal",
  ubicacion_remate: "Federal, Entre Ríos",
  cabezas: 629,
  url_streaming: "https://www.youtube.com/watch?v=abc",
};

const propio = {
  titulo: "Remate Habitual Enero (Virtual)",
  fechaHoraRemate: "2027-01-20T16:30:00Z",
  tipoRemate: "Habitual",
  localidad: "Rosario",
  provincia: "Santa Fe",
  lugar: "Bolsa de Comercio de Rosario",
  cabezas: 0,
  urlStream: "https://www.youtube.com/watch?v=xyz",
  activo: true,
};

describe("Rosgan (rosgan.app)", () => {
  it("mapea una feria de la agenda", () => {
    const r = mapRosganFeria(feria, "2026-12-21");
    expect(r).toMatchObject({
      consignatariaName: "Etchevehere Rural S.R.L.",
      date: "2026-12-28",
      time: "14:00",
      province: "ENTRE RIOS",
      location: "Federal, ENTRE RIOS",
      estimatedHeads: 629,
      source: "tv",
    });
  });

  it("descarta ferias pasadas y sin provincia", () => {
    expect(mapRosganFeria(feria, "2026-12-29")).toBeNull();
    expect(mapRosganFeria({ ...feria, provincia: "" }, "2026-12-21")).toBeNull();
  });

  it("pasa la hora UTC de los remates propios a hora argentina", () => {
    const r = mapRosganPropio(propio, "2026-12-21");
    expect(r).toMatchObject({
      consignatariaName: "Rosgan",
      date: "2027-01-20",
      time: "13:30",
      province: "SANTA FE",
      estimatedHeads: null,
    });
  });

  it("descarta remates propios inactivos o pasados", () => {
    expect(mapRosganPropio({ ...propio, activo: false }, "2026-12-21")).toBeNull();
    expect(mapRosganPropio(propio, "2027-01-21")).toBeNull();
  });
});
