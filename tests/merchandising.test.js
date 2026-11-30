import { describe, expect, it } from "vitest";
import {
  calcularMerchandising,
  normalizarGastos,
} from "../src/merchandising/modeloMerchandising.js";
import { camiseta, merchandisingEjemplo, merchandisingVacio } from "./helpers.js";

describe("Merchandising: un artículo (ejemplo de las camisetas)", () => {
  const r = calcularMerchandising({ nombre: "", gastos: [], articulos: [camiseta()] });
  const a = r.articulos[0];

  it("calcula lo que cuesta el pedido", () => {
    expect(a.costePedido).toBe(150 * 5); // 750
    expect(r.costeTotal).toBe(750);
  });

  it("calcula los ingresos previstos con los dos precios", () => {
    expect(a.ingresosNinos).toBe(100 * 8);
    expect(a.ingresosColab).toBe(20 * 6);
    expect(a.ingresos).toBe(920);
  });

  it("calcula el beneficio estimado y el margen sobre lo ingresado", () => {
    expect(a.beneficio).toBe(170);
    expect(r.beneficio).toBe(170);
    expect(r.margenVentas).toBeCloseTo((170 / 920) * 100, 10);
  });

  it("calcula la ganancia por unidad y su % sobre el coste", () => {
    expect(a.gananciaNinos).toBe(3);
    expect(a.pctNinos).toBe(60);
    expect(a.gananciaColab).toBe(1);
    expect(a.pctColab).toBe(20);
  });

  it("calcula las que sobrarían y lo que cuestan", () => {
    expect(a.vendidas).toBe(120);
    expect(a.sinVender).toBe(30);
    expect(r.costeSinVender).toBe(30 * 5);
  });

  it("calcula el mínimo a vender para cubrir el pedido (al precio medio)", () => {
    // Precio medio = 920 / 120 → 750 / 7,67 = 97,8 → 98 unidades
    expect(a.minimoVender).toBe(98);
  });

  it("calcula el beneficio si se vendieran también las que sobran, a precio de niño", () => {
    expect(r.beneficioSiSeVendenTodas).toBe(170 + 30 * 8);
  });
});

describe("Merchandising: varios artículos y otros gastos", () => {
  const r = calcularMerchandising(merchandisingEjemplo());

  it("suma los otros gastos y los incluye en lo que hay que pagar", () => {
    expect(r.gastos.map((g) => g.importe)).toEqual([25, 15]);
    expect(r.otrosGastos).toBe(40);
    expect(r.costePedido).toBe(750 + 40 * 14); // 1310
    expect(r.costeTotal).toBe(1310 + 40); // 1350
  });

  it("calcula ingresos, beneficio y unidades del total", () => {
    expect(r.ingresos).toBe(920 + 25 * 20 + 5 * 16); // 1500
    expect(r.beneficio).toBe(1500 - 1350); // 150
    expect(r.unidadesPedidas).toBe(190);
    expect(r.unidadesVendidas).toBe(150);
    expect(r.sinVender).toBe(40);
  });

  it("el beneficio total es la suma por artículo menos los otros gastos", () => {
    const porArticulo = r.articulos.reduce((s, a) => s + a.beneficio, 0);
    expect(r.beneficio).toBeCloseTo(porArticulo - r.otrosGastos, 10);
  });

  it("pone nombre por defecto a gastos y artículos sin nombre", () => {
    const rr = calcularMerchandising({
      nombre: "",
      gastos: [{ nombre: "  ", importe: 5 }],
      articulos: [{ ...camiseta(), nombre: "" }],
    });
    expect(rr.gastos[0].nombre).toBe("Otro gasto");
    expect(rr.articulos[0].nombre).toBe("Artículo sin nombre");
  });
});

describe("Merchandising: casos especiales", () => {
  it("acepta el formato antiguo de los presupuestos guardados (un solo importe)", () => {
    expect(normalizarGastos({ otrosGastos: 40 })).toEqual([{ nombre: "Otros gastos", importe: 40 }]);
    expect(normalizarGastos({ otrosGastos: 0 })).toEqual([]);
    const r = calcularMerchandising({ nombre: "", otrosGastos: 40, articulos: [camiseta()] });
    expect(r.otrosGastos).toBe(40);
    expect(r.beneficio).toBe(170 - 40);
  });

  it("limpia importes no numéricos de los gastos", () => {
    expect(normalizarGastos({ gastos: [{ nombre: "Envío", importe: "abc" }] })).toEqual([
      { nombre: "Envío", importe: 0 },
    ]);
  });

  it("detecta cuando se prevé vender más de las que se piden", () => {
    const r = calcularMerchandising({
      nombre: "",
      gastos: [],
      articulos: [{ ...camiseta(), pedidas: 100 }], // 120 previstas
    });
    expect(r.articulos[0].vendidasDeMas).toBe(20);
    expect(r.articulos[0].sinVender).toBe(0);
    expect(r.hayVendidasDeMas).toBe(true);
  });

  it("si se vende por debajo del coste, ni vendiéndolas todas se cubre el pedido", () => {
    const r = calcularMerchandising({
      nombre: "",
      gastos: [],
      articulos: [{ ...camiseta(), precioNinos: 4, precioColab: 4 }],
    });
    const a = r.articulos[0];
    expect(a.gananciaNinos).toBe(-1);
    expect(a.minimoVender).toBeGreaterThan(a.pedidas);
    expect(r.beneficio).toBeLessThan(0);
  });

  it("sin coste ni precios no calcula porcentajes ni mínimos", () => {
    const r = calcularMerchandising(merchandisingVacio());
    const a = r.articulos[0];
    expect(a.pctNinos).toBeNull();
    expect(a.minimoVender).toBeNull();
    expect(r.margenVentas).toBeNull();
    expect(r.beneficio).toBe(0);
    expect(r.costeTotal).toBe(0);
  });
});
