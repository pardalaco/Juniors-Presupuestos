// Botón "Descargar PDF" del merchandising: lee el formulario, calcula con el
// mismo modelo que la página y genera el documento.

import { calcularMerchandising, leerDatosMerchandising } from "./modeloMerchandising.js";
import { crearPDFMerchandising } from "./pdfMerchandising.js";
import { nombreArchivo } from "../shared/pdfKit.js";
import { cargarFuentesPDF } from "../shared/pdfFonts.js";

export async function generatePDF() {
  // calculaMerchandising.js expone sus listas en window.articulos y window.gastos.
  const d = leerDatosMerchandising(window.articulos || [], window.gastos || []);
  const r = calcularMerchandising(d);
  const fecha = new Date().toLocaleDateString("es-ES");
  const fuentes = await cargarFuentesPDF();
  crearPDFMerchandising(d, r, fecha, fuentes).save(
    nombreArchivo("merchandising", d.nombre),
  );
}

document.getElementById("generatePDF")?.addEventListener("click", generatePDF);
