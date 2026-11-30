// Cálculo del merchandising (camisetas, sudaderas…).
// Funciones puras (salvo leerDatosMerchandising): las usan la página y el
// PDF, así los dos muestran siempre las mismas cifras.
//
// Por cada artículo: se piden N unidades a un coste por unidad y se venden
// a dos precios, uno para niños y otro para colaboradores. Puede que no se
// vendan todas.

/** Artículo vacío, como aparece al añadir uno nuevo. */
export const articuloVacio = () => ({
  nombre: "",
  pedidas: 0,
  coste: 0,
  precioNinos: 0,
  vendidasNinos: 0,
  precioColab: 0,
  vendidasColab: 0,
});

/** Otro gasto vacío (envío, diseño…), como aparece al añadir uno nuevo. */
export const gastoVacio = () => ({ nombre: "", importe: 0 });

/**
 * Lee el formulario.
 * @param {Array<object>} articulos lista de artículos que mantiene la página
 * @param {Array<object>} gastos    lista de otros gastos que mantiene la página
 */
export function leerDatosMerchandising(articulos, gastos = []) {
  return {
    nombre: document.getElementById("nombreMerchandising").value.trim(),
    gastos: gastos.map((g) => ({ ...g })),
    articulos: articulos.map((a) => ({ ...a })),
  };
}

/**
 * Otros gastos del pedido, normalizados. Acepta el formato antiguo de los
 * presupuestos guardados (un solo importe en "otrosGastos").
 */
export function normalizarGastos(d) {
  if (Array.isArray(d.gastos)) {
    return d.gastos.map((g) => ({
      nombre: String(g?.nombre ?? ""),
      importe: Number(g?.importe) || 0,
    }));
  }
  const antiguo = Number(d.otrosGastos) || 0;
  return antiguo ? [{ nombre: "Otros gastos", importe: antiguo }] : [];
}

export function calcularMerchandising(d) {
  const gastos = normalizarGastos(d).map((g) => ({
    ...g,
    nombre: g.nombre.trim() || "Otro gasto",
  }));
  const otrosGastos = gastos.reduce((s, g) => s + g.importe, 0);

  const articulos = d.articulos.map((a) => {
    const vendidas = a.vendidasNinos + a.vendidasColab;
    const costePedido = a.pedidas * a.coste;
    const ingresosNinos = a.vendidasNinos * a.precioNinos;
    const ingresosColab = a.vendidasColab * a.precioColab;
    const ingresos = ingresosNinos + ingresosColab;

    // Precio medio al que se vende; sin ventas todavía, el de niños.
    const precioMedio = vendidas > 0 ? ingresos / vendidas : a.precioNinos;
    const sinVender = Math.max(0, a.pedidas - vendidas);

    return {
      ...a,
      nombre: a.nombre || "Artículo sin nombre",
      vendidas,
      sinVender,
      vendidasDeMas: Math.max(0, vendidas - a.pedidas),
      costePedido,
      ingresosNinos,
      ingresosColab,
      ingresos,
      beneficio: ingresos - costePedido,
      // Lo que se gana con cada unidad vendida y en % sobre lo que cuesta.
      gananciaNinos: a.precioNinos - a.coste,
      gananciaColab: a.precioColab - a.coste,
      pctNinos: a.coste > 0 ? ((a.precioNinos - a.coste) / a.coste) * 100 : null,
      pctColab: a.coste > 0 ? ((a.precioColab - a.coste) / a.coste) * 100 : null,
      // Unidades que hay que vender (al precio medio) para pagar el pedido.
      minimoVender: precioMedio > 0 ? Math.ceil(costePedido / precioMedio) : null,
      costeSinVender: sinVender * a.coste,
      // Si las que quedan se vendieran a precio de niño.
      ingresosPendientes: sinVender * a.precioNinos,
    };
  });

  const suma = (campo) => articulos.reduce((s, a) => s + a[campo], 0);

  const costePedido = suma("costePedido");
  const ingresos = suma("ingresos");
  const costeTotal = costePedido + otrosGastos;
  const beneficio = ingresos - costeTotal;

  return {
    articulos,
    unidadesPedidas: suma("pedidas"),
    unidadesVendidas: suma("vendidas"),
    sinVender: suma("sinVender"),
    hayVendidasDeMas: articulos.some((a) => a.vendidasDeMas > 0),
    costePedido,
    gastos, // otros gastos, uno a uno
    otrosGastos, // su suma
    costeTotal,
    ingresos,
    beneficio,
    // Margen sobre lo vendido: de cada euro que entra, cuánto es beneficio.
    margenVentas: ingresos > 0 ? (beneficio / ingresos) * 100 : null,
    costeSinVender: suma("costeSinVender"),
    beneficioSiSeVendenTodas: beneficio + suma("ingresosPendientes"),
  };
}
