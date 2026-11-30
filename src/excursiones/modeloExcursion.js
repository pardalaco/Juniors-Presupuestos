// Cálculo del presupuesto de una excursión.
// Funciones puras (salvo leerDatosExcursion): las usan la página y el PDF,
// así los dos muestran siempre las mismas cifras.

/**
 * Lee el formulario. Un campo vacío cuenta como 0.
 * @param {Array<{name: string, price: number, mode: string}>} actividades
 */
export function leerDatosExcursion(actividades) {
  const valor = (id) => document.getElementById(id).value;
  const entero = (id) => parseInt(valor(id)) || 0;
  const decimal = (id) => parseFloat(valor(id)) || 0;

  return {
    nombre: valor("nombreExcursion").trim(),
    ninos: entero("ninos"),
    educadores: entero("educadores"),
    pagoEducadores: decimal("pagoEducadores"),
    preeducadores: entero("preeducadores"),
    pagoPreeducadores: decimal("pagoPreeducadores"),
    otros: entero("otros"),
    pagoOtros: decimal("pagoOtros"),
    actividades: actividades.map((a) => ({ ...a })),
  };
}

export function calcularExcursion(d) {
  const grupos = [
    { nombre: "Educadores", personas: d.educadores, paga: d.pagoEducadores },
    { nombre: "Preeducadores", personas: d.preeducadores, paga: d.pagoPreeducadores },
    { nombre: "Otros", personas: d.otros, paga: d.pagoOtros },
  ];
  const personal = d.educadores + d.preeducadores + d.otros;
  const totalPersonas = d.ninos + personal;
  const aportePersonal = grupos.reduce((s, g) => s + g.paga * g.personas, 0);

  // Cada gasto: su coste total y lo que le toca a una persona.
  // "costePorPersona" acumula la parte que también corresponde al personal.
  let costePorPersona = 0;
  const actividades = d.actividades.map((a) => {
    const nombre = a.name || "Nueva actividad";
    let total = a.price;
    let porNino = 0;
    if (a.mode === "total") {
      porNino = totalPersonas > 0 ? a.price / totalPersonas : 0;
      costePorPersona += porNino;
    } else if (a.mode === "porPersona") {
      total = a.price * totalPersonas;
      porNino = a.price;
      costePorPersona += porNino;
    } else if (a.mode === "porNino") {
      total = a.price * d.ninos;
      porNino = a.price;
    }
    return { nombre, precio: a.price, modo: a.mode, total, porNino };
  });

  const gastosTotal = actividades.reduce((s, a) => s + a.total, 0);
  const precioPorNino =
    d.ninos > 0 ? Math.max(0, gastosTotal - aportePersonal) / d.ninos : 0;

  // Parte del personal: lo que cuesta el personal menos lo que aporta,
  // repartido entre los niños. Con las filas de actividades suma el precio.
  const hayPersonal = personal > 0 || aportePersonal > 0;
  const partePersonal =
    hayPersonal && d.ninos > 0
      ? (costePorPersona * personal - aportePersonal) / d.ninos
      : 0;

  return {
    grupos,
    personal,
    totalPersonas,
    aportePersonal,
    actividades,
    costePorPersona,
    gastosTotal,
    precioPorNino,
    hayPersonal,
    partePersonal,
  };
}
