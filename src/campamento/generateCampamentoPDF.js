// Botón "Descargar PDF" del campamento: lee el formulario, calcula con el
// mismo modelo que la página y genera el documento.

import { calcularCampamento, leerDatosCampamento } from "./modeloCampamento.js";
import { crearPDFCampamento } from "./pdfCampamento.js";
import { nombreArchivo } from "../shared/pdfKit.js";
import { cargarFuentesPDF } from "../shared/pdfFonts.js";

export async function generatePDF() {
  const d = leerDatosCampamento();
  const r = calcularCampamento(d);
  const fecha = new Date().toLocaleDateString("es-ES");
  const fuentes = await cargarFuentesPDF();
  crearPDFCampamento(d, r, fecha, fuentes).save(
    nombreArchivo("campamento", d.nombre),
  );
}

document.getElementById("generatePDF")?.addEventListener("click", generatePDF);
