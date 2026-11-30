// Los PDF se generan igual que en la web (mismo modelo y mismo maquetador),
// pero en Node. Para leer su texto se generan SIN fuentes incrustadas
// (Helvetica); con Atkinson se comprueba que se generan y cuántas páginas
// tienen.

import { describe, expect, it } from "vitest";
import { calcularCampamento } from "../src/campamento/modeloCampamento.js";
import { crearPDFCampamento } from "../src/campamento/pdfCampamento.js";
import { calcularExcursion } from "../src/excursiones/modeloExcursion.js";
import { crearPDFExcursion } from "../src/excursiones/pdfExcursion.js";
import { calcularMerchandising } from "../src/merchandising/modeloMerchandising.js";
import { crearPDFMerchandising } from "../src/merchandising/pdfMerchandising.js";
import { nombreArchivo } from "../src/shared/pdfKit.js";
import {
  FECHA,
  campamentoEjemplo,
  campamentoVacio,
  excursionEjemplo,
  excursionVacia,
  fuentesPDF,
  merchandisingEjemplo,
  merchandisingVacio,
  textoPDF,
} from "./helpers.js";

const fuentes = fuentesPDF();

const pdfCampamento = (d, f) => crearPDFCampamento(d, calcularCampamento(d), FECHA, f);
const pdfExcursion = (d, f) => crearPDFExcursion(d, calcularExcursion(d), FECHA, f);
const pdfMerchandising = (d, f) => crearPDFMerchandising(d, calcularMerchandising(d), FECHA, f);

const CALCULADORAS = [
  ["campamento", pdfCampamento, campamentoEjemplo, campamentoVacio],
  ["excursión", pdfExcursion, excursionEjemplo, excursionVacia],
  ["merchandising", pdfMerchandising, merchandisingEjemplo, merchandisingVacio],
];

/** Lo que nunca debe aparecer en un PDF. */
function expectSinValoresRotos(texto) {
  expect(texto).not.toMatch(/NaN|undefined|Infinity|null|\[object Object\]/);
}

describe.each(CALCULADORAS)("PDF de %s: comprobaciones comunes", (_, crear, ejemplo, vacio) => {
  it("se genera con las fuentes incrustadas", () => {
    const doc = crear(ejemplo(), fuentes);
    const salida = doc.output();
    expect(salida.startsWith("%PDF-")).toBe(true);
    expect(salida).toContain("/FontFile2"); // la fuente TTF va dentro del PDF
    expect(doc.getNumberOfPages()).toBe(crear(ejemplo()).getNumberOfPages());
  });

  it("no muestra NaN, undefined ni Infinity con datos de ejemplo", () => {
    expectSinValoresRotos(textoPDF(crear(ejemplo())));
  });

  it("con el formulario vacío se genera en una página y sin valores rotos", () => {
    const doc = crear(vacio());
    expect(doc.getNumberOfPages()).toBe(1);
    expectSinValoresRotos(textoPDF(doc));
  });

  it("numera las páginas y enlaza a la web", () => {
    const doc = crear(ejemplo());
    const n = doc.getNumberOfPages();
    expect(textoPDF(doc, n)).toContain(`Página ${n} de ${n}`);
    expect(doc.output()).toContain("pardalaco.github.io/Juniors-Presupuestos");
  });

  it("la columna de cálculo muestra operaciones, no descripciones", () => {
    const texto = textoPDF(crear(ejemplo()));
    expect(texto).not.toContain("Cómo se calcula");
    expect(texto).toContain("Cálculo");
  });
});

describe("PDF del campamento", () => {
  const doc = pdfCampamento(campamentoEjemplo());
  const texto = textoPDF(doc);

  it("muestra nombre, fecha y las cifras clave", () => {
    expect(texto).toContain("Campamento de verano 2026");
    expect(texto).toContain(`Fecha: ${FECHA}`);
    expect(texto).toContain("322,31 €"); // precio por niño
    expect(texto).toContain("13.630,85 €"); // presupuesto total
    expect(texto).toContain("13.631 €"); // total del campamento
  });

  it("muestra los cálculos con las cifras reales", () => {
    expect(texto).toContain("750 € ÷ 35 niños");
    expect(texto).toContain("(750 € + 150 €) ÷ 35 niños");
    expect(texto).toContain("(171 € - 100 €) × 13");
    expect(texto).toContain("11 € × 9 días × 61 personas");
  });

  it("explica la diferencia de redondeo entre los dos totales", () => {
    expect(texto).toContain("0,15 €");
    expect(texto).toContain("redondear el precio por niño");
  });

  it("ocupa 2 páginas y «Quién paga» pasa entera a la segunda", () => {
    expect(doc.getNumberOfPages()).toBe(2);
    expect(textoPDF(doc, 1)).not.toContain("Quién paga");
    const p2 = textoPDF(doc, 2);
    expect(p2).toContain("Quién paga");
    expect(p2).toContain("Educadores");
    // Cabecera de continuación en la página 2
    expect(p2).toContain("Campamento de verano 2026");
  });

  it("cobrando por noche lo indica en el cálculo", () => {
    const t = textoPDF(pdfCampamento({ ...campamentoEjemplo(), tipoCoste: "noche" }));
    expect(t).toContain("8 noches de estancia");
  });
});

describe("PDF de la excursión", () => {
  const doc = pdfExcursion(excursionEjemplo());
  const texto = textoPDF(doc);

  it("cabe en una página y muestra las cifras clave", () => {
    expect(doc.getNumberOfPages()).toBe(1);
    expect(texto).toContain("Excursión al museo");
    expect(texto).toContain("19,63 €");
    expect(texto).toContain("845 €");
  });

  it("muestra los cálculos con las cifras reales", () => {
    expect(texto).toContain("450 € ÷ 55 personas");
    expect(texto).toContain("5 € × 55 personas");
    expect(texto).toContain("3 € × 40 niños");
    expect(texto).toContain("÷ 40 niños");
  });

  it("no incluye las filas de gasto vacías", () => {
    const d = excursionEjemplo();
    d.actividades.push({ name: "", price: 0, mode: "total" });
    expect(textoPDF(pdfExcursion(d))).not.toContain("Nueva actividad");
  });
});

describe("PDF del merchandising", () => {
  const doc = pdfMerchandising(merchandisingEjemplo());
  const texto = textoPDF(doc);

  it("muestra las cifras clave como estimación", () => {
    expect(texto).toContain("Camisetas de verano 2026");
    expect(texto).toContain("Beneficio estimado");
    expect(texto).toContain("1.350 €"); // hay que pagar
    expect(texto).toContain("150 de 190"); // ventas previstas
    expect(texto).toContain("ventas previstas");
  });

  it("no habla de unidades «vendidas» (son previsiones)", () => {
    expect(texto).not.toMatch(/\bVendidas\b/);
    expect(texto).not.toContain("Ingresos por ventas");
    expect(texto).not.toContain("sin vender");
  });

  it("muestra los cálculos con las cifras reales", () => {
    expect(texto).toContain("100 × 8 € a niños + 20 × 6 € a colaboradores");
    expect(texto).toContain("150 × 5 €");
    expect(texto).toContain("-750 €");
  });

  it("muestra cada otro gasto con su nombre", () => {
    expect(texto).toContain("Envío");
    expect(texto).toContain("Diseño");
    expect(texto).toContain("-25 €");
  });

  it("muestra la ganancia por unidad", () => {
    expect(texto).toContain("8 € (+3 €, +60 %)");
    expect(texto).toContain("6 € (+1 €, +20 %)");
  });

  it("incluye los avisos para tener en cuenta", () => {
    expect(texto).toContain("Para tener en cuenta");
    expect(texto).toContain("al menos 98 de 150");
    expect(texto).toContain("sobrarían 40 unidades");
  });
});

describe("nombreArchivo()", () => {
  it.each([
    ["campamento", "Campamento de verano 2026", "presupuesto-Campamento_de_verano_2026.pdf"],
    ["excursion", "Excursión al museo", "presupuesto-Excursion_al_museo.pdf"], // sin tildes
    ["merchandising", "Camisetas / sudaderas?", "presupuesto-Camisetas_sudaderas.pdf"],
    ["campamento", "", "presupuesto-campamento.pdf"],
    ["excursion", "   ", "presupuesto-excursion.pdf"],
  ])("(%s, %j) → %s", (prefijo, nombre, esperado) => {
    expect(nombreArchivo(prefijo, nombre)).toBe(esperado);
  });
});
