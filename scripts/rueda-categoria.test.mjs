import { describe, it, expect } from "vitest";
import { fechasRueda, entradaObservada, nivelDiario, esRueda, totalCabezas } from "./rueda-categoria.mjs";

const MAG = "mercadoagroganadero.com.ar (observed)";
// Caso real: novillo, ruedas del 01/12 y 02/12/2026.
const ayer = { current: 3938.48, prev: 4061.5, change: -3, source: MAG, observedDate: "01/12/2026", unit: "$/kg" };
const rueda = { current: 3773.61, cabezas: 900, date: "02/12/2026" };

describe("entradaObservada", () => {
  it("rueda nueva: varía contra la anterior y conserva los demás campos", () => {
    expect(entradaObservada(ayer, rueda, MAG)).toMatchObject({
      current: 3773.61, prev: 3938.48, change: -4.2, observedDate: "02/12/2026", latestVolume: 900, unit: "$/kg",
    });
  });
  it("misma rueda otra vez: la variación no cae a 0 %", () => {
    const una = entradaObservada(ayer, rueda, MAG);
    expect(entradaObservada(una, rueda, MAG)).toEqual(una);
  });
  it("misma rueda con precio corregido: sigue midiendo contra la anterior", () => {
    const una = entradaObservada(ayer, rueda, MAG);
    expect(entradaObservada(una, { ...rueda, current: 3938.48 }, MAG)).toMatchObject({ prev: 3938.48, change: 0 });
  });
  it("una rueda más vieja no pisa a la publicada, ni cruzando el año", () => {
    expect(entradaObservada(ayer, { current: 1, date: "27/11/2026" }, MAG)).toBe(ayer);
    const enero = { ...ayer, observedDate: "05/01/2027" };
    expect(entradaObservada(enero, { current: 1, date: "30/12/2026" }, MAG)).toBe(enero);
  });
  it("sin dato previo no inventa variación", () => {
    expect(entradaObservada(undefined, rueda, MAG)).toMatchObject({ prev: 3773.61, change: 0 });
  });
});

describe("fechasRueda", () => {
  it("después del cierre empieza por hoy; antes, por ayer", () => {
    expect(fechasRueda(new Date("2026-12-02T17:00:00Z"))[0]).toBe("02/12/2026");
    expect(fechasRueda(new Date("2026-12-02T16:59:00Z"))[0]).toBe("01/12/2026");
  });
  it("pasada la medianoche UTC sigue siendo el día argentino", () => {
    expect(fechasRueda(new Date("2026-12-03T01:00:00Z"))).toEqual([
      "02/12/2026", "01/12/2026", "30/11/2026", "29/11/2026", "28/11/2026", "27/11/2026",
    ]);
  });
});

describe("nivelDiario", () => {
  const lunes = new Date("2026-12-01T18:00:00Z");
  const a = nivelDiario({ current: 100, prev: 90, unit: "ARS" }, 110, lunes);
  it("día nuevo: varía contra el último nivel", () => {
    expect(a).toMatchObject({ current: 110, prev: 100, change: 10, unit: "ARS" });
  });
  it("otra corrida el mismo día (también pasada la medianoche UTC) no borra la variación", () => {
    expect(nivelDiario(a, 110, new Date("2026-12-02T01:00:00Z"))).toEqual(a);
    expect(nivelDiario(a, 105, lunes)).toMatchObject({ prev: 100, change: 5 });
  });
  it("al día siguiente mueve la base", () => {
    expect(nivelDiario(a, 110, new Date("2026-12-02T18:00:00Z"))).toMatchObject({ prev: 110, change: 0 });
  });
});

it("esRueda distingue una rueda de un ingreso suelto", () => {
  expect([2004, 3821, 30, 0].map(esRueda)).toEqual([true, true, false, false]);
});

it("un día de pocas cabezas no cuenta como rueda, y Totales no se suma dos veces", () => {
  const dia = (...n) => [...n.map((cabezas) => ({ cabezas })), { category: "Totales", cabezas: 9999 }];
  expect(totalCabezas(dia(22, 69, 278, 168, 15))).toBe(552); // 23/12/2026
  expect(esRueda(totalCabezas(dia(22, 69, 278, 168, 15)))).toBe(false);
  expect(esRueda(totalCabezas(dia(714, 2446, 2763, 1527, 192)))).toBe(true); // 22/12/2026
});
