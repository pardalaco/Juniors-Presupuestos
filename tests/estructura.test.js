// Comprobaciones de que el HTML y el código encajan: si se renombra un id,
// se quita una página de la build o se rompe la numeración de la guía,
// la web falla en silencio. Estos tests lo detectan antes del push.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { raiz } from "./helpers.js";

const leer = (ruta) => readFileSync(raiz + ruta, "utf8");

const CALCULADORAS = [
  { pagina: "calculadora_campamento.html", carpeta: "campamento" },
  { pagina: "calculadora_excursiones.html", carpeta: "excursiones" },
  { pagina: "calculadora_merchandising.html", carpeta: "merchandising" },
];

// Módulos compartidos que cargan todas las calculadoras.
const COMPARTIDOS = ["src/shared/guardados.js", "src/shared/tutorial.js", "src/shared/ui.js"];

const idsUsados = (codigo) =>
  [...codigo.matchAll(/getElementById\("([\w-]+)"\)/g)].map((m) => m[1]);

describe.each(CALCULADORAS)("$pagina", ({ pagina, carpeta }) => {
  const html = leer(pagina);
  const scripts = [
    ...readdirSync(`${raiz}src/${carpeta}`).map((f) => `src/${carpeta}/${f}`),
    ...COMPARTIDOS,
  ];

  it("tiene todos los id que usa su código", () => {
    const faltan = new Set();
    for (const script of scripts) {
      for (const id of idsUsados(leer(script))) {
        if (!html.includes(`id="${id}"`)) faltan.add(`${id} (en ${script})`);
      }
    }
    expect([...faltan]).toEqual([]);
  });

  it("los scripts que carga existen", () => {
    const srcs = [...html.matchAll(/<script[^>]+src="\.\/([^"]+)"/g)].map((m) => m[1]);
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) expect(existsSync(raiz + src), src).toBe(true);
  });

  it("los pasos de la guía son 1, 2, 3… sin huecos ni repetidos", () => {
    const pasos = [...html.matchAll(/data-tour="(\d+)"/g)].map((m) => Number(m[1]));
    const ordenados = [...pasos].sort((a, b) => a - b);
    expect(ordenados).toEqual(ordenados.map((_, i) => i + 1));
    expect(html).toMatch(/<body data-tour-page="[\w-]+"/);
  });

  it("cada paso de la guía tiene título y texto", () => {
    const pasos = html.split(/data-tour="\d+"/).slice(1);
    for (const resto of pasos) {
      const atributos = resto.slice(0, resto.indexOf(">"));
      expect(atributos).toMatch(/data-tour-title="[^"]+"/);
      expect(atributos).toMatch(/data-tour-text="[^"]+"/);
    }
  });

  it("está incluida en la build de Vite", () => {
    expect(leer("vite.config.js")).toContain(`"${pagina}"`);
  });

  it("está enlazada desde la portada", () => {
    expect(leer("index.html")).toContain(`href="${pagina}"`);
  });
});

describe("Fuentes del PDF", () => {
  it.each(["Regular", "Bold", "Italic"])("existe AtkinsonHyperlegible-%s.ttf", (estilo) => {
    expect(existsSync(`${raiz}src/assets/fonts/AtkinsonHyperlegible-${estilo}.ttf`)).toBe(true);
  });
});
