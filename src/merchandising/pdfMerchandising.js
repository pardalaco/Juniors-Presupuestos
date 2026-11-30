// Contenido del PDF de merchandising. Sin acceso al DOM: recibe los datos
// del formulario (d) y el resultado de calcularMerchandising (r).

import { crearDocumento, euros } from "../shared/pdfKit.js";

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const porcentaje = (n) => `${Math.round(n)} %`;

export function crearPDFMerchandising(d, r, fecha, fuentes) {
  const kit = crearDocumento({ fuentes });

  // Otros gastos con importe (los que se dejaron vacíos no aparecen).
  const gastos = r.gastos.filter((g) => g.importe !== 0);

  // Los artículos que se dejaron completamente vacíos no aparecen.
  const articulos = r.articulos.filter(
    (a, i) =>
      (d.articulos[i].nombre || "").trim() ||
      a.pedidas || a.coste || a.precioNinos || a.precioColab || a.vendidas,
  );

  kit.cabecera({
    tipo: "Presupuesto de merchandising",
    titulo: d.nombre || "Merchandising",
    detalles: [
      plural(articulos.length, "artículo", "artículos"),
      `${plural(r.unidadesPedidas, "unidad pedida", "unidades pedidas")}`,
      `${plural(r.unidadesVendidas, "vendida", "vendidas")}`,
    ],
    fecha,
  });

  kit.resumen([
    {
      etiqueta: r.beneficio < 0 ? "Pérdida" : "Beneficio",
      valor: euros(r.beneficio),
      nota:
        r.margenVentas !== null && r.beneficio >= 0
          ? `El ${porcentaje(r.margenVentas)} de lo ingresado`
          : "Ingresos menos costes",
      tono: "marker",
    },
    {
      etiqueta: "Hay que pagar",
      valor: euros(r.costeTotal),
      nota: "Pedido y otros gastos",
      tono: "pine",
    },
    {
      etiqueta: "Vendidas",
      valor: `${r.unidadesVendidas} de ${r.unidadesPedidas}`,
      nota: r.sinVender ? `Quedan ${r.sinVender} sin vender` : "No queda ninguna",
      tono: "plain",
    },
  ]);

  // 1. De dónde sale el beneficio: el cálculo real de cada línea.
  const calculoVentas = (a) => {
    const partes = [];
    if (a.vendidasNinos) partes.push(`${a.vendidasNinos} × ${euros(a.precioNinos)} a niños`);
    if (a.vendidasColab) partes.push(`${a.vendidasColab} × ${euros(a.precioColab)} a colaboradores`);
    return partes.join(" + ");
  };
  kit.tabla({
    titulo: "De dónde sale el beneficio",
    explicacion: "Lo que se ingresa vendiendo, menos lo que cuesta el pedido y los otros gastos.",
    columnas: [
      { titulo: "Concepto", ancho: 52 },
      { titulo: "Cálculo", secundaria: true },
      { titulo: "Importe", ancho: 32, alinear: "right" },
    ],
    filas: [
      ...articulos.map((a) => [`Ventas: ${a.nombre}`, calculoVentas(a), euros(a.ingresos)]),
      ...articulos.map((a) => [
        `Pedido: ${a.nombre}`,
        `${a.pedidas} × ${euros(a.coste)}`,
        euros(-a.costePedido),
      ]),
      ...gastos.map((g) => [g.nombre, "", euros(-g.importe)]),
    ],
    total: [r.beneficio < 0 ? "Pérdida" : "Beneficio", "", euros(r.beneficio)],
    tonoTotal: "marker",
  });

  // 2. Por artículo
  const filasArticulo = articulos.map((a) => [
    a.nombre,
    `${a.vendidas} de ${a.pedidas}`,
    euros(a.costePedido),
    euros(a.ingresos),
    euros(a.beneficio),
  ]);
  gastos.forEach((g) => {
    filasArticulo.push([g.nombre, "", euros(g.importe), "", euros(-g.importe)]);
  });
  kit.tabla({
    titulo: "Desglose por artículo",
    explicacion: "Lo que cuesta pedir cada artículo, lo que se ingresa vendiéndolo y lo que queda; debajo, los otros gastos.",
    columnas: [
      { titulo: "Artículo" },
      { titulo: "Vendidas", ancho: 26, alinear: "right" },
      { titulo: "Coste", ancho: 30, alinear: "right" },
      { titulo: "Ingresos", ancho: 30, alinear: "right" },
      { titulo: "Beneficio", ancho: 30, alinear: "right" },
    ],
    filas: filasArticulo,
    total: [
      "Total",
      `${r.unidadesVendidas} de ${r.unidadesPedidas}`,
      euros(r.costeTotal),
      euros(r.ingresos),
      euros(r.beneficio),
    ],
    tonoTotal: "pine",
  });

  // 3. Precios y ganancia por unidad
  const precio = (p, ganancia, pct) => {
    if (!p) return "—";
    const signo = ganancia >= 0 ? "+" : "";
    const extra = pct === null ? "" : `, ${signo}${porcentaje(pct)}`;
    return `${euros(p)} (${signo}${euros(ganancia)}${extra})`;
  };
  kit.tabla({
    titulo: "Precios y ganancia por unidad",
    explicacion:
      "Entre paréntesis, lo que se gana con cada unidad vendida y ese margen en % sobre lo que cuesta.",
    columnas: [
      { titulo: "Artículo" },
      { titulo: "Coste", ancho: 24, alinear: "right" },
      { titulo: "A niños", ancho: 42, alinear: "right" },
      { titulo: "A colaboradores", ancho: 42, alinear: "right" },
    ],
    filas: articulos.map((a) => [
      a.nombre,
      euros(a.coste),
      precio(a.precioNinos, a.gananciaNinos, a.pctNinos),
      precio(a.precioColab, a.gananciaColab, a.pctColab),
    ]),
  });

  // 4. Para tener en cuenta
  const notas = [];
  articulos.forEach((a) => {
    if (a.costePedido > 0 && a.minimoVender !== null) {
      notas.push(
        a.minimoVender > a.pedidas
          ? `${a.nombre}: ni vendiendo todas se cubre lo que cuesta el pedido.`
          : `${a.nombre}: hay que vender al menos ${a.minimoVender} de ${a.pedidas} para cubrir lo que cuesta.`,
      );
    }
    if (a.vendidasDeMas > 0) {
      notas.push(`${a.nombre}: hay ${a.vendidas} vendidas pero solo ${a.pedidas} pedidas.`);
    }
  });
  if (r.sinVender > 0) {
    notas.push(
      `Quedan ${plural(r.sinVender, "unidad", "unidades")} sin vender, que costaron ${euros(r.costeSinVender)}. ` +
        `Si se vendieran a precio de niño, el beneficio sería de ${euros(r.beneficioSiSeVendenTodas)}.`,
    );
  }
  if (notas.length) {
    kit.lista({ titulo: "Para tener en cuenta", items: notas });
  }

  kit.pies();
  return kit.doc;
}
