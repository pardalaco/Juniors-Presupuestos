// Botón "Descargar PDF" de la excursión: lee el formulario, calcula con el
// mismo modelo que la página y genera el documento.

import { calcularExcursion, leerDatosExcursion } from "./modeloExcursion.js";
import { crearPDFExcursion } from "./pdfExcursion.js";
import { nombreArchivo } from "../shared/pdfKit.js";
import { cargarFuentesPDF } from "../shared/pdfFonts.js";

export async function generatePDF() {
  // calculaExcursiones.js expone la lista de gastos en window.activities.
  const d = leerDatosExcursion(window.activities || []);
  const r = calcularExcursion(d);
  const fecha = new Date().toLocaleDateString("es-ES");
  const fuentes = await cargarFuentesPDF();
  crearPDFExcursion(d, r, fecha, fuentes).save(
    nombreArchivo("excursion", d.nombre),
  );
}

document.getElementById("generatePDF")?.addEventListener("click", generatePDF);
