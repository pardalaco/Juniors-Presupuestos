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
      `${plural(r.unidadesVendidas, "venta prevista", "ventas previstas")}`,
    ],
    fecha,
  });

  kit.resumen([
    {
      etiqueta: r.beneficio < 0 ? "Pérdida estimada" : "Beneficio estimado",
      valor: euros(r.beneficio),
      nota:
        r.margenVentas !== null && r.beneficio >= 0
          ? `El ${porcentaje(r.margenVentas)} de los ingresos previstos`
          : "Ingresos previstos menos costes",
      tono: "marker",
    },
    {
      etiqueta: "Hay que pagar",
      valor: euros(r.costeTotal),
      nota: "Pedido y otros gastos",
      tono: "pine",
    },
    {
      etiqueta: "Ventas previstas",
      valor: `${r.unidadesVendidas} de ${r.unidadesPedidas}`,
      nota: r.sinVender ? `Sobrarían ${r.sinVender}` : "No sobraría ninguna",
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
    titulo: "De dónde sale el beneficio estimado",
    explicacion: "Lo que se prevé ingresar vendiendo, menos lo que cuesta el pedido y los otros gastos.",
    columnas: [
      { titulo: "Concepto", ancho: 52 },
      { titulo: "Cálculo", secundaria: true },
      { titulo: "Importe", ancho: 32, alinear: "right" },
    ],
    filas: [
      ...articulos.map((a) => [`Ventas previstas: ${a.nombre}`, calculoVentas(a), euros(a.ingresos)]),
      ...articulos.map((a) => [
        `Pedido: ${a.nombre}`,
        `${a.pedidas} × ${euros(a.coste)}`,
        euros(-a.costePedido),
      ]),
      ...gastos.map((g) => [g.nombre, "", euros(-g.importe)]),
    ],
    total: [r.beneficio < 0 ? "Pérdida estimada" : "Beneficio estimado", "", euros(r.beneficio)],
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
    explicacion: "Según las ventas previstas: lo que cuesta pedir cada artículo, lo que se ingresaría y lo que quedaría; debajo, los otros gastos.",
    columnas: [
      { titulo: "Artículo" },
      { titulo: "Ventas previstas", ancho: 32, alinear: "right" },
      { titulo: "Coste", ancho: 28, alinear: "right" },
      { titulo: "Ingresos", ancho: 28, alinear: "right" },
      { titulo: "Beneficio", ancho: 28, alinear: "right" },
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
          ? `${a.nombre}: ni vendiendo todas se cubriría lo que cuesta el pedido.`
          : `${a.nombre}: hay que vender al menos ${a.minimoVender} de ${a.pedidas} para cubrir lo que cuesta.`,
      );
    }
    if (a.vendidasDeMas > 0) {
      notas.push(`${a.nombre}: se prevé vender ${a.vendidas} pero solo se piden ${a.pedidas}.`);
    }
  });
  if (r.sinVender > 0) {
    notas.push(
      `Según la previsión sobrarían ${plural(r.sinVender, "unidad", "unidades")}, que cuestan ${euros(r.costeSinVender)}. ` +
        `Si también se vendieran, a precio de niño, el beneficio sería de ${euros(r.beneficioSiSeVendenTodas)}.`,
    );
  }
  if (notas.length) {
    kit.lista({ titulo: "Para tener en cuenta", items: notas });
  }

  kit.pies();
  return kit.doc;
}
