// Cálculo del presupuesto de un campamento.
// Funciones puras (salvo leerDatosCampamento): las usan la página y el PDF,
// así los dos muestran siempre las mismas cifras.

// Reparte un importe entre n; sin n (aún no hay niños o días) devuelve 0.
export const entre = (importe, n) => (n > 0 ? importe / n : 0);
export const redondear = (n) => Math.round(n * 100) / 100;

/** Lee el formulario. Un campo vacío cuenta como 0. */
export function leerDatosCampamento() {
  const valor = (id) => document.getElementById(id).value;
  const entero = (id) => parseInt(valor(id)) || 0;
  const decimal = (id) => parseFloat(valor(id)) || 0;

  return {
    nombre: valor("nombreCampamento").trim(),
    dias: entero("dias"),
    ninos: entero("ninos"),
    tipoCoste: valor("tipoCoste"), // "dia" | "noche"
    costeDia: decimal("costeDia"),
    precioComida: decimal("precioComida"),
    margen: decimal("margen"),
    educadores: entero("educadores"),
    precioEducador: decimal("precioEducador"),
    preeducadores: entero("preeducadores"),
    precioPreeducador: decimal("precioPreeducador"),
    cocina: entero("cocina"),
    precioCocina: decimal("precioCocina"),
    autobus: decimal("autobus"),
    material: decimal("material"),
    furgoneta: decimal("furgoneta"),
    gasolina: decimal("gasolina"),
  };
}

export function calcularCampamento(d) {
  // Si se cobra por noche, la última noche no tiene coste de estancia.
  const diasEstancia =
    d.tipoCoste === "noche" ? Math.max(0, d.dias - 1) : d.dias;

  const grupos = [
    { nombre: "Educadores", personas: d.educadores, paga: d.precioEducador },
    { nombre: "Preeducadores", personas: d.preeducadores, paga: d.precioPreeducador },
    { nombre: "Cocina y otros", personas: d.cocina, paga: d.precioCocina },
  ];
  const personal = d.educadores + d.preeducadores + d.cocina;
  const totalPersonas = d.ninos + personal;

  // Estancia + comida de una persona durante todo el campamento.
  const estanciaComida = d.costeDia * diasEstancia + d.precioComida * d.dias;
  const costePersonaDia = entre(estanciaComida, d.dias);

  // Cada persona del personal cuesta lo mismo que un niño; lo que no cubre
  // con su pago lo reparten los niños.
  const costeRealPersonal = costePersonaDia * d.dias;
  const subvencionPersonal = grupos.reduce(
    (suma, g) => suma + (costeRealPersonal - g.paga) * g.personas,
    0,
  );

  // Lo que paga cada niño, por conceptos (el orden importa para la suma).
  const porNino = {
    estanciaComida,
    autobus: entre(d.autobus, d.ninos),
    material: entre(d.material, d.ninos),
    furgoneta: entre(d.furgoneta + d.gasolina, d.ninos),
    personal: entre(subvencionPersonal, d.ninos),
    margen: d.margen,
  };
  const precioPorNino = redondear(
    porNino.estanciaComida +
      porNino.autobus +
      porNino.material +
      porNino.furgoneta +
      porNino.personal +
      porNino.margen,
  );

  // Lo que pagan entre todos: niños + personal.
  const pagadoPersonal = grupos.reduce((s, g) => s + g.paga * g.personas, 0);
  const presupuestoTotal = redondear(precioPorNino * d.ninos + pagadoPersonal);

  // Lo que cuesta el campamento, por conceptos.
  const conceptos = {
    estancia: redondear(d.costeDia * diasEstancia * totalPersonas),
    comida: redondear(d.precioComida * d.dias * totalPersonas),
    transporte: redondear(d.autobus + d.furgoneta + d.gasolina),
    material: redondear(d.material),
    margen: redondear(d.margen * d.ninos),
  };
  const costeTotal = redondear(
    Object.values(conceptos).reduce((s, v) => s + v, 0),
  );

  return {
    diasEstancia,
    grupos,
    personal,
    totalPersonas,
    costePersonaDia,
    subvencionPersonal,
    porNino,
    precioPorNino,
    pagadoPersonal,
    presupuestoTotal,
    conceptos,
    costeTotal,
  };
}
