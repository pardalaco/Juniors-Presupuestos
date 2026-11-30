import { describe, expect, it } from "vitest";
import { calcularCampamento } from "../src/campamento/modeloCampamento.js";
import { campamentoEjemplo, campamentoVacio } from "./helpers.js";

const todosLosNumeros = (obj) =>
  JSON.stringify(obj, (_, v) => (typeof v === "number" && !Number.isFinite(v) ? "NO_FINITO" : v));

describe("Campamento: cálculo", () => {
  const d = campamentoEjemplo();
  const r = calcularCampamento(d);

  it("calcula el precio por niño del ejemplo", () => {
    expect(r.precioPorNino).toBe(322.31);
  });

  it("calcula personal y participantes", () => {
    expect(r.personal).toBe(26);
    expect(r.totalPersonas).toBe(61);
  });

  it("desglosa lo que paga cada niño", () => {
    expect(r.porNino.estanciaComida).toBe(11 * 9 + 8 * 9); // 171
    expect(r.porNino.autobus).toBeCloseTo(750 / 35, 10);
    expect(r.porNino.material).toBeCloseTo(850 / 35, 10);
    expect(r.porNino.furgoneta).toBeCloseTo((750 + 150) / 35, 10);
    expect(r.porNino.margen).toBe(20);
    // Lo que el personal no cubre: (171 − 100)×13 + (171 − 150)×7 + (171 − 0)×6
    expect(r.subvencionPersonal).toBe(71 * 13 + 21 * 7 + 171 * 6); // 2096
    expect(r.porNino.personal).toBeCloseTo(2096 / 35, 10);
  });

  it("las partes por niño suman el precio por niño", () => {
    const suma = Object.values(r.porNino).reduce((s, v) => s + v, 0);
    expect(suma).toBeCloseTo(r.precioPorNino, 2);
  });

  it("calcula el coste del campamento por conceptos", () => {
    expect(r.conceptos).toEqual({
      estancia: 11 * 9 * 61, // 6039
      comida: 8 * 9 * 61, // 4392
      transporte: 750 + 750 + 150, // 1650
      material: 850,
      margen: 20 * 35, // 700
    });
    expect(r.costeTotal).toBe(13631);
  });

  it("lo que pagan niños y personal cubre el coste (salvo el redondeo a céntimos)", () => {
    expect(r.presupuestoTotal).toBe(13630.85);
    // Como mucho medio céntimo por niño de diferencia.
    expect(Math.abs(r.presupuestoTotal - r.costeTotal)).toBeLessThanOrEqual(d.ninos * 0.005 + 1e-9);
  });

  it("cobrando por noche, la última noche no tiene estancia", () => {
    const rn = calcularCampamento({ ...d, tipoCoste: "noche" });
    expect(rn.diasEstancia).toBe(8);
    expect(rn.porNino.estanciaComida).toBe(11 * 8 + 8 * 9); // la comida sigue siendo de 9 días
    expect(rn.conceptos.estancia).toBe(11 * 8 * 61);
  });

  it("con el formulario vacío todo es 0 y no hay NaN ni Infinity", () => {
    const rv = calcularCampamento(campamentoVacio());
    expect(rv.precioPorNino).toBe(0);
    expect(rv.presupuestoTotal).toBe(0);
    expect(rv.costeTotal).toBe(0);
    expect(todosLosNumeros(rv)).not.toContain("NO_FINITO");
    expect(todosLosNumeros(rv)).not.toContain("null");
  });

  it("sin niños no divide entre cero", () => {
    const rs = calcularCampamento({ ...d, ninos: 0 });
    expect(rs.porNino.autobus).toBe(0);
    expect(rs.porNino.personal).toBe(0);
    expect(todosLosNumeros(rs)).not.toContain("NO_FINITO");
  });
});
