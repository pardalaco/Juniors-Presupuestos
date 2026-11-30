// Contenido del PDF del campamento. Sin acceso al DOM: recibe los datos
// del formulario (d) y el resultado de calcularCampamento (r).

import { crearDocumento, euros } from "../shared/pdfKit.js";

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function crearPDFCampamento(d, r, fecha, fuentes) {
  const kit = crearDocumento({ fuentes });
  const porNoche = d.tipoCoste === "noche";
  const unidadEstancia = porNoche
    ? plural(r.diasEstancia, "noche", "noches")
    : plural(r.diasEstancia, "día", "días");

  kit.cabecera({
    tipo: "Presupuesto de campamento",
    titulo: d.nombre || "Campamento",
    detalles: [
      plural(d.dias, "día", "días"),
      plural(d.ninos, "niño", "niños"),
      `${r.personal} de personal`,
    ],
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
      valor: euros(r.presupuestoTotal),
      nota: "Niños y personal juntos",
      tono: "pine",
    },
    {
      etiqueta: "Participantes",
      valor: String(r.totalPersonas),
      nota: `${plural(d.ninos, "niño", "niños")} y ${r.personal} de personal`,
      tono: "plain",
    },
  ]);

  // 1. Lo que paga cada niño
  const entreNinos = `÷ ${plural(d.ninos, "niño", "niños")}`;
  // Parte del personal: (coste de cada persona − lo que paga) × personas, por grupo.
  const calculoPersonal = r.grupos
    .filter((g) => g.personas > 0)
    .map((g) => `(${euros(r.porNino.estanciaComida)} - ${euros(g.paga)}) × ${g.personas}`)
    .join(" + ");
  kit.tabla({
    titulo: "Lo que paga cada niño",
    explicacion: "Su estancia y comida, su parte de los gastos comunes y lo que el personal no cubre con su pago.",
    columnas: [
      { titulo: "Concepto", ancho: 48 },
      { titulo: "Cálculo", secundaria: true },
      { titulo: "Por niño", ancho: 30, alinear: "right" },
    ],
    filas: [
      [
        "Estancia y comida",
        `${euros(d.costeDia)} × ${unidadEstancia} de estancia + ${euros(d.precioComida)} × ${plural(d.dias, "día", "días")} de comida`,
        euros(r.porNino.estanciaComida),
      ],
      ["Autobús", `${euros(d.autobus)} ${entreNinos}`, euros(r.porNino.autobus)],
      ["Material", `${euros(d.material)} ${entreNinos}`, euros(r.porNino.material)],
      [
        "Furgoneta y gasolina",
        `(${euros(d.furgoneta)} + ${euros(d.gasolina)}) ${entreNinos}`,
        euros(r.porNino.furgoneta),
      ],
      [
        "Parte del personal",
        calculoPersonal
          ? `${calculoPersonal} = ${euros(r.subvencionPersonal)} ${entreNinos}`
          : "",
        euros(r.porNino.personal),
      ],
      ["Margen", "", euros(r.porNino.margen)],
    ],
    total: ["Precio por niño", "", euros(r.precioPorNino)],
    tonoTotal: "marker",
  });

  // 2. Presupuesto del campamento
  const personas = plural(r.totalPersonas, "persona", "personas");
  kit.tabla({
    titulo: "Presupuesto del campamento",
    explicacion: "Lo que cuesta el campamento completo, por conceptos.",
    columnas: [
      { titulo: "Concepto", ancho: 48 },
      { titulo: "Cálculo", secundaria: true },
      { titulo: "Total", ancho: 30, alinear: "right" },
    ],
    filas: [
      [
        "Estancia",
        `${euros(d.costeDia)} × ${unidadEstancia} × ${personas}`,
        euros(r.conceptos.estancia),
      ],
      [
        "Comida",
        `${euros(d.precioComida)} × ${plural(d.dias, "día", "días")} × ${personas}`,
        euros(r.conceptos.comida),
      ],
      [
        "Transporte",
        `Autobús ${euros(d.autobus)} + furgoneta ${euros(d.furgoneta)} + gasolina ${euros(d.gasolina)}`,
        euros(r.conceptos.transporte),
      ],
      ["Material", "", euros(r.conceptos.material)],
      [
        "Margen",
        `${euros(d.margen)} × ${plural(d.ninos, "niño", "niños")}`,
        euros(r.conceptos.margen),
      ],
    ],
    total: ["Total del campamento", "", euros(r.costeTotal)],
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
      ["Niños", String(d.ninos), euros(r.precioPorNino), euros(r.precioPorNino * d.ninos)],
      ...grupos.map((g) => [g.nombre, String(g.personas), euros(g.paga), euros(g.paga * g.personas)]),
    ],
    total: ["Total", String(d.ninos + r.personal), "", euros(r.presupuestoTotal)],
    tonoTotal: "pine",
  });

  const diferencia = Math.round((r.presupuestoTotal - r.costeTotal) * 100) / 100;
  // Solo si la diferencia es de redondeo (como mucho medio céntimo por niño).
  if (Math.abs(diferencia) >= 0.01 && Math.abs(diferencia) <= d.ninos * 0.005 + 0.01) {
    kit.nota(
      `La diferencia de ${euros(Math.abs(diferencia))} con el total del campamento se debe a redondear el precio por niño a céntimos.`,
    );
  }

  kit.pies();
  return kit.doc;
}
