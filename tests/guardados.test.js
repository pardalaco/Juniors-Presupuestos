// @vitest-environment jsdom
// Presupuestos guardados en el navegador (src/shared/guardados.js),
// probados con un DOM simulado y el localStorage de jsdom.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { registrarGuardado } from "../src/shared/guardados.js";

// jsdom no implementa estas APIs del navegador.
HTMLDialogElement.prototype.showModal ??= function () {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function () {
  this.open = false;
};
Element.prototype.scrollIntoView ??= () => {};

const $ = (sel) => document.querySelector(sel);
const nombres = () => [...document.querySelectorAll(".saved-name")].map((n) => n.textContent);
const boton = (nombre, texto) =>
  [...document.querySelectorAll(".saved-item")]
    .find((li) => li.querySelector(".saved-name").textContent === nombre)
    .querySelector(`button[aria-label^="${texto}"]`);

let formulario;

function montar() {
  document.body.innerHTML = `
    <button id="abrirGuardados"><span class="saved-count">0</span></button>
    <dialog id="guardados">
      <button class="drawer-close"></button>
      <p class="saved-empty"></p>
      <ul class="saved-list"></ul>
    </dialog>
    <main id="contenido"></main>
    <button id="guardarPresupuesto"></button>
    <button id="guardarComoNuevo" hidden></button>
    <p id="estadoGuardado"></p>`;

  formulario = { nombre: "", ninos: 0 };
  registrarGuardado({
    tipo: "campamento",
    nombrePorDefecto: "Campamento",
    leer: () => ({ ...formulario }),
    escribir: (datos) => {
      formulario = { ...datos };
    },
    resumen: () => ({ precioPorNino: formulario.ninos * 10, total: 0 }),
  });
}

const guardar = () => $("#guardarPresupuesto").click();
const guardarComoNuevo = () => $("#guardarComoNuevo").click();

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  montar();
});

describe("Guardar presupuestos en el navegador", () => {
  it("sin guardados muestra el aviso de lista vacía y el contador a 0", () => {
    expect($(".saved-count").textContent).toBe("0");
    expect($(".saved-empty").hidden).toBe(false);
    expect($(".saved-list").hidden).toBe(true);
  });

  it("guardar crea un presupuesto y actualiza la lista", () => {
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();
    expect($(".saved-count").textContent).toBe("1");
    expect($(".saved-empty").hidden).toBe(true);
    expect(nombres()).toEqual(["Verano"]);
    expect($(".saved-meta").textContent).toContain("300 € por niño");
    expect($("#estadoGuardado").textContent).toContain("Guardado como «Verano»");
  });

  it("lo guarda en localStorage con todos los datos", () => {
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();
    const guardados = JSON.parse(localStorage.getItem("presupuestosGuardados:campamento"));
    expect(guardados).toHaveLength(1);
    expect(guardados[0].datos).toEqual({ nombre: "Verano", ninos: 30 });
  });

  it("tras guardar, «Guardar cambios» actualiza el mismo sin duplicarlo", () => {
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();
    expect($("#guardarPresupuesto").textContent).toBe("Guardar cambios");
    expect($("#guardarComoNuevo").hidden).toBe(false);

    formulario.ninos = 40;
    guardar();
    expect(nombres()).toEqual(["Verano"]);
    expect($(".saved-meta").textContent).toContain("400 € por niño");
  });

  it("«Guardar como uno nuevo» crea otro", () => {
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();
    formulario.nombre = "Invierno";
    guardarComoNuevo();
    expect(nombres().sort()).toEqual(["Invierno", "Verano"]);
  });

  it("sin nombre se guarda como «Campamento del <fecha>»", () => {
    formulario = { nombre: "", ninos: 5 };
    guardar();
    expect(nombres()[0]).toMatch(/^Campamento del \d{1,2}\/\d{1,2}\/\d{4}$/);
  });

  it("abrir rellena el formulario, marca el abierto y cierra el panel", () => {
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();
    montar(); // como si se volviera a entrar en la página

    $("#abrirGuardados").click();
    expect($("#guardados").open).toBe(true);
    boton("Verano", "Abrir").click();

    expect(formulario).toEqual({ nombre: "Verano", ninos: 30 });
    expect($(".saved-item").classList.contains("is-open")).toBe(true);
    expect($("#guardados").open).toBe(false);
  });

  it("pide confirmación antes de abrir otro si hay cambios sin guardar", () => {
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();
    montar();
    formulario = { nombre: "A medias", ninos: 1 }; // cambios sin guardar

    window.confirm.mockReturnValue(false);
    boton("Verano", "Abrir").click();
    expect(window.confirm).toHaveBeenCalled();
    expect(formulario.nombre).toBe("A medias"); // no se ha abierto

    window.confirm.mockReturnValue(true);
    boton("Verano", "Abrir").click();
    expect(formulario.nombre).toBe("Verano");
  });

  it("eliminar pide confirmación y quita el presupuesto", () => {
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();

    window.confirm.mockReturnValue(false);
    boton("Verano", "Eliminar").click();
    expect(nombres()).toEqual(["Verano"]);

    window.confirm.mockReturnValue(true);
    boton("Verano", "Eliminar").click();
    expect(nombres()).toEqual([]);
    expect($(".saved-count").textContent).toBe("0");
    expect($("#guardarPresupuesto").textContent).toBe("Guardar presupuesto");
  });

  it("la ✕ y el clic fuera de la columna cierran el panel", () => {
    $("#abrirGuardados").click();
    $(".drawer-close").click();
    expect($("#guardados").open).toBe(false);

    $("#abrirGuardados").click();
    $("#guardados").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect($("#guardados").open).toBe(false);
  });

  it("cada calculadora tiene su propia lista", () => {
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();
    expect(localStorage.getItem("presupuestosGuardados:excursion")).toBeNull();
  });

  it("ignora datos corruptos en localStorage", () => {
    localStorage.setItem("presupuestosGuardados:campamento", "esto no es JSON");
    montar();
    expect($(".saved-count").textContent).toBe("0");
  });

  it("avisa si el navegador no deja guardar", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    formulario = { nombre: "Verano", ninos: 30 };
    guardar();
    expect($("#estadoGuardado").textContent).toContain("No se ha podido guardar");
    expect(nombres()).toEqual([]);
  });
});
