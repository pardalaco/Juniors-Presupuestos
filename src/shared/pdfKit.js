// Piezas de maquetación comunes a los PDF de presupuesto (jsPDF, A4, mm).
// Prioridad: que se entienda. Una cifra clave arriba, tablas con
// "cómo se calcula" en lenguaje llano y una fila de total en cada tabla.

import { jsPDF } from "jspdf";

// Colores de la web (styles.css).
const C = {
  ink: [23, 32, 61],
  soft: [70, 80, 110],
  faint: [100, 109, 138],
  line: [211, 217, 228],
  pen: [35, 64, 184],
  penWash: [234, 238, 251],
  pine: [29, 106, 76],
  pineWash: [226, 241, 233],
  marker: [255, 233, 77],
  markerWash: [255, 248, 196],
  paper: [245, 247, 250],
};

const URL_WEB = "https://pardalaco.github.io/Juniors-Presupuestos/";

import { euros } from "./formato.js";

export { euros };

/** Nombre de archivo seguro a partir del nombre de la actividad. */
export function nombreArchivo(prefijo, nombre) {
  const limpio = (nombre || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "_");
  return limpio ? `presupuesto-${limpio}.pdf` : `presupuesto-${prefijo}.pdf`;
}

/**
 * @param {{ fuentes?: { regular: string, bold: string, italic: string } }} opciones
 *   fuentes: TTF de Atkinson Hyperlegible en base64. Sin ellas se usa
 *   Helvetica, cuyo "€" algunos visores dibujan pegado al texto siguiente.
 */
export function crearDocumento({ fuentes } = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const PAGE_W = 210;
  const PAGE_H = 297;
  const M = 18; // margen
  const CW = PAGE_W - 2 * M; // ancho útil
  const BOTTOM = PAGE_H - 20; // por debajo va el pie
  let y = M;

  let familia = "helvetica";
  if (fuentes?.regular && fuentes?.bold && fuentes?.italic) {
    for (const [estilo, datos] of Object.entries({
      normal: fuentes.regular,
      bold: fuentes.bold,
      italic: fuentes.italic,
    })) {
      const archivo = `Atkinson-${estilo}.ttf`;
      doc.addFileToVFS(archivo, datos);
      doc.addFont(archivo, "Atkinson", estilo);
    }
    familia = "Atkinson";
  }

  const color = (c) => doc.setTextColor(...c);
  const font = (estilo, size) => {
    doc.setFont(familia, estilo);
    doc.setFontSize(size);
  };

  // Texto de la cabecera pequeña de las páginas 2 en adelante.
  let cabeceraContinuacion = "";

  function nuevaPagina() {
    doc.addPage();
    y = M + 8; // deja sitio a la cabecera de continuación
  }

  function asegurarEspacio(alto) {
    if (y + alto > BOTTOM) nuevaPagina();
  }

  /** Cabecera: tipo, título grande, detalles y fecha. */
  function cabecera({ tipo, titulo, detalles = [], fecha }) {
    cabeceraContinuacion = `${titulo}  ·  ${tipo}`;
    doc.setFillColor(...C.pen);
    doc.rect(0, 0, PAGE_W, 3, "F");

    y = M + 2;
    font("bold", 10);
    color(C.pen);
    doc.text(tipo, M, y);

    font("normal", 9.5);
    color(C.faint);
    doc.text(`Fecha: ${fecha}`, M + CW, y, { align: "right" });

    y += 9;
    font("bold", 22);
    color(C.ink);
    const lineas = doc.splitTextToSize(titulo, CW);
    doc.text(lineas, M, y);
    y += (lineas.length - 1) * 8.5;

    if (detalles.length) {
      y += 6.5;
      font("normal", 10.5);
      color(C.soft);
      doc.text(detalles.join("   ·   "), M, y);
    }

    y += 5.5;
    doc.setDrawColor(...C.line);
    doc.setLineWidth(0.3);
    doc.line(M, y, M + CW, y);
    y += 7;
  }

  /**
   * Fila de tarjetas con las cifras clave.
   * tono: "marker" (precio por niño), "pine" (total) o "plain".
   */
  function resumen(tarjetas) {
    const gap = 4;
    const h = 27;
    const w = (CW - gap * (tarjetas.length - 1)) / tarjetas.length;
    asegurarEspacio(h + 6);

    tarjetas.forEach((t, i) => {
      const x = M + i * (w + gap);
      const pad = 4.5;

      if (t.tono === "marker") {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...C.ink);
        doc.setLineWidth(0.6);
        doc.roundedRect(x, y, w, h, 2, 2, "FD");
      } else {
        doc.setFillColor(...(t.tono === "pine" ? C.pineWash : C.paper));
        doc.roundedRect(x, y, w, h, 2, 2, "F");
      }

      font("bold", 9.5);
      color(t.tono === "pine" ? C.pine : C.soft);
      doc.text(t.etiqueta, x + pad, y + 6.5);

      // Cifra grande; se reduce si no cabe.
      let size = 20;
      font("bold", size);
      while (doc.getTextWidth(t.valor) > w - 2 * pad - 2 && size > 12) {
        size -= 1;
        doc.setFontSize(size);
      }
      const base = y + 16.3;
      if (t.tono === "marker") {
        const tw = doc.getTextWidth(t.valor);
        doc.setFillColor(...C.marker);
        doc.rect(x + pad - 1.2, base - size * 0.3, tw + 2.4, size * 0.4, "F");
      }
      color(t.tono === "pine" ? C.pine : C.ink);
      doc.text(t.valor, x + pad, base);

      if (t.nota) {
        font("normal", 8.5);
        color(C.faint);
        doc.text(doc.splitTextToSize(t.nota, w - 2 * pad)[0], x + pad, y + 22.6);
      }
    });

    y += h + 8;
  }

  /** Título de sección con una frase que explica qué muestra. */
  /** Alto que ocupará el título de sección y su explicación. */
  function altoSeccion(explicacion) {
    if (!explicacion) return 7.2;
    font("normal", 9.5);
    return 7.2 + doc.splitTextToSize(explicacion, CW).length * 4.2;
  }

  /** Título de sección con una frase que explica qué muestra. */
  function seccion(titulo, explicacion) {
    font("bold", 13);
    color(C.ink);
    doc.text(titulo, M, y);
    y += 5.2;
    if (explicacion) {
      font("normal", 9.5);
      color(C.faint);
      const lineas = doc.splitTextToSize(explicacion, CW);
      doc.text(lineas, M, y);
      y += lineas.length * 4.2;
    }
    y += 2;
  }

  /**
   * Sección con tabla. Se mide entera antes de dibujarla: si no cabe en lo
   * que queda de página pero sí en una página nueva, pasa completa a la
   * siguiente (así un título nunca se queda solo al final de una página).
   * columnas: [{ titulo, ancho (mm, o null = resto), alinear, secundaria }]
   * filas: arrays de textos. total: array de textos (fila final destacada).
   * tonoTotal: "marker" | "pine" | "plain".
   */
  function tabla({ titulo, explicacion, columnas, filas, total, tonoTotal = "plain" }) {
    const fijo = columnas.reduce((s, c) => s + (c.ancho || 0), 0);
    const flexibles = columnas.filter((c) => !c.ancho).length || 1;
    const anchos = columnas.map((c) => c.ancho || (CW - fijo) / flexibles);
    const xs = anchos.map((_, i) => M + anchos.slice(0, i).reduce((a, b) => a + b, 0));
    const padX = 2.2;
    const padY = 1.9;
    const lineH = 4.2;
    const ALTO_ENCABEZADO = 6.5;
    const ALTO_TOTAL = 9;

    const xTexto = (i) =>
      columnas[i].alinear === "right" ? xs[i] + anchos[i] - padX : xs[i] + padX;
    const estiloCelda = (i) =>
      columnas[i].secundaria ? ["normal", 9] : [i === 0 ? "bold" : "normal", 10];

    // Medir: líneas de cada celda y alto de cada fila.
    const medidas = filas.map((fila) => {
      const celdas = fila.map((texto, i) => {
        font(...estiloCelda(i));
        return doc.splitTextToSize(String(texto ?? ""), anchos[i] - 2 * padX);
      });
      const alto = Math.max(...celdas.map((l) => l.length)) * lineH + 2 * padY;
      return { celdas, alto };
    });
    const altoSec = titulo ? altoSeccion(explicacion) : 0;
    const altoTabla =
      ALTO_ENCABEZADO +
      medidas.reduce((s, m) => s + m.alto, 0) +
      (total ? ALTO_TOTAL : 0);

    if (y + altoSec + altoTabla > BOTTOM && altoSec + altoTabla <= BOTTOM - M) {
      nuevaPagina();
    } else {
      // Tabla más larga que una página: al menos título, cabecera y 2 filas.
      const primeras = medidas.slice(0, 2).reduce((s, m) => s + m.alto, 0);
      asegurarEspacio(altoSec + ALTO_ENCABEZADO + primeras);
    }

    if (titulo) seccion(titulo, explicacion);

    function encabezado() {
      font("bold", 8.5);
      color(C.faint);
      columnas.forEach((c, i) => {
        doc.text(c.titulo || "", xTexto(i), y + 4, { align: c.alinear || "left" });
      });
      y += ALTO_ENCABEZADO;
      doc.setDrawColor(...C.ink);
      doc.setLineWidth(0.35);
      doc.line(M, y, M + CW, y);
    }

    encabezado();

    medidas.forEach(({ celdas, alto }) => {
      if (y + alto > BOTTOM) {
        nuevaPagina();
        encabezado();
      }

      celdas.forEach((lineas, i) => {
        font(...estiloCelda(i));
        color(columnas[i].secundaria ? C.soft : C.ink);
        doc.text(lineas, xTexto(i), y + padY + 3.2, {
          align: columnas[i].alinear || "left",
          lineHeightFactor: lineH / (doc.getFontSize() * 0.3528),
        });
      });

      y += alto;
      doc.setDrawColor(...C.line);
      doc.setLineWidth(0.25);
      doc.line(M, y, M + CW, y);
    });

    if (total) {
      asegurarEspacio(ALTO_TOTAL);
      const fondo = { marker: C.markerWash, pine: C.pineWash, plain: C.paper }[tonoTotal];
      doc.setFillColor(...fondo);
      doc.rect(M, y, CW, ALTO_TOTAL, "F");
      doc.setDrawColor(...C.ink);
      doc.setLineWidth(0.5);
      doc.line(M, y, M + CW, y);

      font("bold", 10.5);
      total.forEach((texto, i) => {
        color(tonoTotal === "pine" && i === total.length - 1 ? C.pine : C.ink);
        doc.text(String(texto ?? ""), xTexto(i), y + 6, {
          align: columnas[i].alinear || "left",
        });
      });
      y += ALTO_TOTAL;
    }

    y += 7.5;
  }

  /**
   * Sección con una lista de frases (viñetas), para avisos y observaciones.
   * Igual que tabla(): si cabe entera en una página nueva y no en esta, salta.
   */
  function lista({ titulo, explicacion, items }) {
    const lineH = 4.6;
    const sep = 2.4;
    font("normal", 10);
    const bloques = items.map((t) => doc.splitTextToSize(String(t), CW - 6));
    const altoItem = (l) => l.length * lineH + sep;
    const altoItems = bloques.reduce((s, l) => s + altoItem(l), 0);
    const altoSec = titulo ? altoSeccion(explicacion) : 0;

    if (y + altoSec + altoItems > BOTTOM && altoSec + altoItems <= BOTTOM - M) {
      nuevaPagina();
    } else {
      asegurarEspacio(altoSec + (bloques[0] ? altoItem(bloques[0]) : 0));
    }
    if (titulo) seccion(titulo, explicacion);
    y -= 1; // las viñetas van más pegadas al título que una tabla

    bloques.forEach((lineas) => {
      asegurarEspacio(altoItem(lineas));
      doc.setFillColor(...C.pen);
      doc.circle(M + 1.2, y + 2.2, 0.9, "F");
      font("normal", 10);
      color(C.ink);
      doc.text(lineas, M + 5, y + 3.3, {
        lineHeightFactor: lineH / (10 * 0.3528),
      });
      y += altoItem(lineas);
    });
    y += 6;
  }

  /** Aclaración pequeña justo debajo de la tabla anterior. */
  function nota(texto) {
    font("italic", 8.5);
    color(C.faint);
    const lineas = doc.splitTextToSize(texto, CW);
    y -= 3; // pegada a la tabla a la que se refiere
    asegurarEspacio(lineas.length * 4 + 2);
    doc.text(lineas, M, y);
    y += lineas.length * 4 + 6;
  }

  /** Pie en todas las páginas: enlace a la web y número de página. */
  function pies() {
    const n = doc.getNumberOfPages();
    for (let p = 1; p <= n; p++) {
      doc.setPage(p);

      // Páginas 2+: recordatorio de a qué presupuesto pertenecen.
      if (p > 1 && cabeceraContinuacion) {
        doc.setFillColor(...C.pen);
        doc.rect(0, 0, PAGE_W, 3, "F");
        font("bold", 9);
        color(C.faint);
        doc.text(cabeceraContinuacion, M, M - 2);
        doc.setDrawColor(...C.line);
        doc.setLineWidth(0.25);
        doc.line(M, M + 1, M + CW, M + 1);
      }

      const yPie = PAGE_H - 11;
      doc.setDrawColor(...C.line);
      doc.setLineWidth(0.25);
      doc.line(M, yPie - 5, M + CW, yPie - 5);
      font("normal", 8.5);
      color(C.faint);
      const texto = "Hecho con Presupuestos Juniors";
      doc.text(texto, M, yPie);
      doc.link(M, yPie - 4, doc.getTextWidth(texto), 5, { url: URL_WEB });
      doc.text(`Página ${p} de ${n}`, M + CW, yPie, { align: "right" });
    }
  }

  return { doc, euros, cabecera, resumen, tabla, lista, nota, pies };
}
