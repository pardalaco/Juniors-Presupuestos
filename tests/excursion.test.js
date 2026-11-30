import { describe, expect, it } from "vitest";
import { calcularExcursion } from "../src/excursiones/modeloExcursion.js";
import { excursionEjemplo, excursionVacia } from "./helpers.js";

describe("Excursión: cálculo", () => {
  const d = excursionEjemplo();
  const r = calcularExcursion(d);

  it("cuenta personas y lo que aporta el personal", () => {
    expect(r.personal).toBe(15);
    expect(r.totalPersonas).toBe(55);
    expect(r.aportePersonal).toBe(12 * 5); // 60
  });

  it("calcula el total de cada gasto según cómo se cobra", () => {
    const [autobus, museo, taller] = r.actividades;
    expect(autobus.total).toBe(450); // importe total
    expect(museo.total).toBe(5 * 55); // por persona
    expect(taller.total).toBe(3 * 40); // solo por niño
    expect(r.gastosTotal).toBe(845);
  });

  it("calcula el precio por niño: (gastos − aporte) / niños", () => {
    expect(r.precioPorNino).toBeCloseTo((845 - 60) / 40, 10); // 19,625
  });

  it("el desglose por niño (gastos + parte del personal) suma el precio por niño", () => {
    const [autobus, museo, taller] = r.actividades;
    expect(autobus.porNino).toBeCloseTo(450 / 55, 10);
    expect(museo.porNino).toBe(5);
    expect(taller.porNino).toBe(3);
    expect(r.hayPersonal).toBe(true);
    expect(r.partePersonal).toBeCloseTo(((450 / 55 + 5) * 15 - 60) / 40, 10);

    const suma = r.actividades.reduce((s, a) => s + a.porNino, 0) + r.partePersonal;
    expect(suma).toBeCloseTo(r.precioPorNino, 10);
  });

  it("si el personal aporta más que los gastos, los niños pagan 0", () => {
    const rr = calcularExcursion({ ...d, pagoEducadores: 1000 });
    expect(rr.precioPorNino).toBe(0);
  });

  it("sin personal no hay parte del personal", () => {
    const rr = calcularExcursion({ ...d, educadores: 0, preeducadores: 0, pagoEducadores: 0 });
    expect(rr.hayPersonal).toBe(false);
    expect(rr.partePersonal).toBe(0);
    expect(rr.precioPorNino).toBeCloseTo((450 + 5 * 40 + 3 * 40) / 40, 10);
  });

  it("pone nombre por defecto a los gastos sin nombre", () => {
    const rr = calcularExcursion({ ...d, actividades: [{ name: "", price: 10, mode: "total" }] });
    expect(rr.actividades[0].nombre).toBe("Nueva actividad");
  });

  it("con el formulario vacío todo es 0 y no hay NaN ni Infinity", () => {
    const rv = calcularExcursion(excursionVacia());
    expect(rv.precioPorNino).toBe(0);
    expect(rv.gastosTotal).toBe(0);
    for (const a of rv.actividades) {
      expect(Number.isFinite(a.porNino)).toBe(true);
    }
  });
});
