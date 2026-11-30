// Carga (una sola vez) las fuentes TTF que se incrustan en el PDF.
// Si fallan, el PDF se genera igualmente con Helvetica.

import regularUrl from "../assets/fonts/AtkinsonHyperlegible-Regular.ttf?url";
import boldUrl from "../assets/fonts/AtkinsonHyperlegible-Bold.ttf?url";
import italicUrl from "../assets/fonts/AtkinsonHyperlegible-Italic.ttf?url";

let cargando = null;

function aBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binario = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binario);
}

async function descargar(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No se pudo cargar ${url}`);
  return aBase64(await res.arrayBuffer());
}

/** @returns {Promise<{regular: string, bold: string, italic: string} | undefined>} */
export function cargarFuentesPDF() {
  cargando ??= Promise.all([regularUrl, boldUrl, italicUrl].map(descargar))
    .then(([regular, bold, italic]) => ({ regular, bold, italic }))
    .catch((error) => {
      console.warn("PDF sin fuentes propias:", error);
      cargando = null; // reintentar la próxima vez
      return undefined;
    });
  return cargando;
}
