// Contenido del PDF de la excursión. Sin acceso al DOM: recibe los datos
// del formulario (d) y el resultado de calcularExcursion (r).

import { crearDocumento, euros } from "../shared/pdfKit.js";

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function crearPDFExcursion(d, r, fecha, fuentes) {
  const kit = crearDocumento({ fuentes });
  const ninos = plural(d.ninos, "niño", "niños");
  const personas = plural(r.totalPersonas, "persona", "personas");

  // Las filas de gasto que se dejaron vacías no aparecen en el PDF.
  const actividades = r.actividades.filter(
    (a, i) => a.precio !== 0 || (d.actividades[i].name || "").trim(),
  );
  // Precio redondeado a céntimos, como se muestra; así "paga cada uno ×
  // niños" cuadra a la vista. El posible desfase se explica en una nota.
  const totalPagadoNinos = (Math.round(r.precioPorNino * 100) / 100) * d.ninos;
  const totalPagado = totalPagadoNinos + r.aportePersonal;

  kit.cabecera({
    tipo: "Presupuesto de excursión",
    titulo: d.nombre || "Excursión",
    detalles: [ninos, `${r.personal} de personal`],
    fecha,
  });

  kit.resumen([
    {
      etiqueta: "Precio por niño",
      valor: euros(r.precioPorNino),
      nota: "Lo que paga cada niño",
      tono: "marker",
    },
    {
      etiqueta: "Presupuesto total",
      valor: euros(r.gastosTotal),
      nota: "Suma de todos los gastos",
      tono: "pine",
    },
    {
      etiqueta: "Participantes",
      valor: String(r.totalPersonas),
      nota: `${ninos} y ${r.personal} de personal`,
      tono: "plain",
    },
  ]);

  // 1. Lo que paga cada niño
  const filasNino = actividades.map((a) => [
    a.nombre,
    a.modo === "total"
      ? `${euros(a.precio)} entre ${personas}`
      : a.modo === "porPersona"
        ? "Precio por persona"
        : "Precio por niño",
    euros(a.porNino),
  ]);
  if (r.hayPersonal) {
    filasNino.push([
      "Parte del personal",
      `Lo que corresponde a ${r.personal} de personal (${euros(r.costePorPersona)} × ${r.personal}) menos lo que aportan (${euros(r.aportePersonal)}), ${"entre " + ninos}`,
      euros(r.partePersonal),
    ]);
  }
  kit.tabla({
    titulo: "Lo que paga cada niño",
    explicacion: r.hayPersonal
      ? "Cada niño paga su parte de cada gasto y la parte del personal que este no cubre con lo que aporta."
      : "Cada niño paga su parte de cada gasto.",
    columnas: [
      { titulo: "Concepto", ancho: 48 },
      { titulo: "Cómo se calcula", secundaria: true },
      { titulo: "Por niño", ancho: 30, alinear: "right" },
    ],
    filas: filasNino,
    total: ["Precio por niño", "", euros(r.precioPorNino)],
    tonoTotal: "marker",
  });

  // 2. Presupuesto de la excursión
  kit.tabla({
    titulo: "Presupuesto de la excursión",
    explicacion: "Lo que cuesta la excursión completa, gasto por gasto.",
    columnas: [
      { titulo: "Gasto", ancho: 48 },
      { titulo: "Cómo se calcula", secundaria: true },
      { titulo: "Total", ancho: 30, alinear: "right" },
    ],
    filas: actividades.map((a) => [
      a.nombre,
      a.modo === "porPersona"
        ? `${euros(a.precio)} × ${personas}`
        : a.modo === "porNino"
          ? `${euros(a.precio)} × ${ninos}`
          : "Importe total",
      euros(a.total),
    ]),
    total: ["Total de la excursión", "", euros(r.gastosTotal)],
    tonoTotal: "pine",
  });

  // 3. Quién paga
  const grupos = r.grupos.filter((g) => g.personas > 0);
  kit.tabla({
    titulo: "Quién paga",
    explicacion: "Cómo se reparte el presupuesto entre los niños y el personal.",
    columnas: [
      { titulo: "Grupo" },
      { titulo: "Personas", ancho: 26, alinear: "right" },
      { titulo: "Paga cada uno", ancho: 36, alinear: "right" },
      { titulo: "Total", ancho: 34, alinear: "right" },
    ],
    filas: [
      ["Niños", String(d.ninos), euros(r.precioPorNino), euros(totalPagadoNinos)],
      ...grupos.map((g) => [g.nombre, String(g.personas), euros(g.paga), euros(g.paga * g.personas)]),
    ],
    total: ["Total", String(r.totalPersonas), "", euros(totalPagado)],
    tonoTotal: "pine",
  });

  const diferencia = Math.round((totalPagado - r.gastosTotal) * 100) / 100;
  if (Math.abs(diferencia) >= 0.01) {
    kit.nota(
      diferencia > 0 && r.aportePersonal > r.gastosTotal
        ? `Lo que aporta el personal supera los gastos en ${euros(diferencia)}; por eso los niños no pagan nada.`
        : `La diferencia de ${euros(Math.abs(diferencia))} con el total de la excursión se debe a redondear el precio por niño a céntimos.`,
    );
  }

  kit.pies();
  return kit.doc;
}
