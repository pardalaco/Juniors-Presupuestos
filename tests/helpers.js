// Utilidades y datos de ejemplo compartidos por los tests.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const raiz = fileURLToPath(new URL("..", import.meta.url));

/** Las fuentes TTF del PDF en base64, como las carga la web. */
export function fuentesPDF() {
  const leer = (estilo) =>
    readFileSync(`${raiz}src/assets/fonts/AtkinsonHyperlegible-${estilo}.ttf`).toString("base64");
  return { regular: leer("Regular"), bold: leer("Bold"), italic: leer("Italic") };
}

/**
 * Texto de una página del PDF (1 = primera) o de todo el documento.
 * Solo es legible si el PDF se generó SIN fuentes incrustadas (Helvetica):
 * con Atkinson el texto se guarda como índices de glifos.
 * En Helvetica el "€" se escribe como el byte 0x80; aquí se devuelve como "€".
 * Los paréntesis y barras van escapados en el PDF ("\(") y aquí se limpian.
 */
export function textoPDF(doc, pagina) {
  const paginas = doc.internal.pages; // [0] está vacío; las páginas empiezan en 1
  const contenido =
    pagina === undefined
      ? paginas.slice(1).map((p) => p.join("\n")).join("\n")
      : paginas[pagina].join("\n");
  return contenido.replace(/\u0080/g, "€").replace(/\\([()\\])/g, "$1");
}

export const FECHA = "30/11/2026";

// ------------------------------------------------------------------
// Datos de ejemplo (los mismos que se usaron al diseñar cada calculadora)
// ------------------------------------------------------------------

export const campamentoEjemplo = () => ({
  nombre: "Campamento de verano 2026",
  dias: 9,
  ninos: 35,
  tipoCoste: "dia",
  costeDia: 11,
  precioComida: 8,
  margen: 20,
  educadores: 13,
  precioEducador: 100,
  preeducadores: 7,
  precioPreeducador: 150,
  cocina: 6,
  precioCocina: 0,
  autobus: 750,
  material: 850,
  furgoneta: 750,
  gasolina: 150,
});

export const campamentoVacio = () =>
  Object.fromEntries(
    Object.entries(campamentoEjemplo()).map(([k, v]) => [
      k,
      k === "nombre" ? "" : k === "tipoCoste" ? "dia" : 0,
    ]),
  );

export const excursionEjemplo = () => ({
  nombre: "Excursión al museo",
  ninos: 40,
  educadores: 12,
  pagoEducadores: 5,
  preeducadores: 3,
  pagoPreeducadores: 0,
  otros: 0,
  pagoOtros: 0,
  actividades: [
    { name: "Autobús", price: 450, mode: "total" },
    { name: "Entrada al museo", price: 5, mode: "porPersona" },
    { name: "Taller", price: 3, mode: "porNino" },
  ],
});

export const excursionVacia = () => ({
  nombre: "",
  ninos: 0,
  educadores: 0,
  pagoEducadores: 0,
  preeducadores: 0,
  pagoPreeducadores: 0,
  otros: 0,
  pagoOtros: 0,
  actividades: [{ name: "", price: 0, mode: "total" }],
});

// Ejemplo del enunciado: camisetas que cuestan 5 € y se venden a 8 € (niños)
// y 6 € (colaboradores); se piden 150 y se prevé vender 120.
export const camiseta = () => ({
  nombre: "Camiseta",
  pedidas: 150,
  coste: 5,
  precioNinos: 8,
  vendidasNinos: 100,
  precioColab: 6,
  vendidasColab: 20,
});

export const merchandisingEjemplo = () => ({
  nombre: "Camisetas de verano 2026",
  gastos: [
    { nombre: "Envío", importe: 25 },
    { nombre: "Diseño", importe: 15 },
  ],
  articulos: [
    camiseta(),
    {
      nombre: "Sudadera",
      pedidas: 40,
      coste: 14,
      precioNinos: 20,
      vendidasNinos: 25,
      precioColab: 16,
      vendidasColab: 5,
    },
  ],
});

export const merchandisingVacio = () => ({
  nombre: "",
  gastos: [{ nombre: "", importe: 0 }],
  articulos: [
    {
      nombre: "",
      pedidas: 0,
      coste: 0,
      precioNinos: 0,
      vendidasNinos: 0,
      precioColab: 0,
      vendidasColab: 0,
    },
  ],
});
