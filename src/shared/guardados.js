// Presupuestos guardados en el propio navegador (localStorage).
// No hay servidor ni base de datos: los datos solo existen en este
// navegador y dispositivo, y se pierden si se borran los datos del sitio.
//
// Cada calculadora llama a registrarGuardado() con un adaptador:
//   tipo               "campamento" | "excursion" (separa las listas)
//   nombrePorDefecto   p. ej. "Campamento", si no se ha puesto nombre
//   leer()             devuelve los datos del formulario (objeto JSON)
//   escribir(datos)    rellena el formulario con esos datos y recalcula
//   resumen()          { precioPorNino, total } o { texto } para mostrar en la lista
//   tipo también puede ser "merchandising"
//
// HTML necesario:
//   #guardados         <dialog> lateral (izquierda) con .saved-list,
//                      .saved-empty y .drawer-close
//   #abrirGuardados    botón de la barra superior que lo abre
//   .saved-count       contador(es) del número de guardados
//   #guardarPresupuesto, #guardarComoNuevo y #estadoGuardado en el resultado

import { euros } from "./formato.js";

const VERSION = 1;
const clave = (tipo) => `presupuestosGuardados:${tipo}`;

function leerLista(tipo) {
  try {
    const lista = JSON.parse(localStorage.getItem(clave(tipo)) || "[]");
    return Array.isArray(lista)
      ? lista.filter((p) => p && p.id && p.datos && p.v === VERSION)
      : [];
  } catch {
    return [];
  }
}

function escribirLista(tipo, lista) {
  localStorage.setItem(clave(tipo), JSON.stringify(lista)); // puede lanzar
}

const nuevoId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const fechaHora = (iso) =>
  new Date(iso).toLocaleString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export function registrarGuardado({
  tipo,
  nombrePorDefecto,
  leer,
  escribir,
  resumen,
}) {
  const panel = document.getElementById("guardados");
  const lista = panel?.querySelector(".saved-list");
  const vacio = panel?.querySelector(".saved-empty");
  const contadores = document.querySelectorAll(".saved-count");
  const btnAbrirPanel = document.getElementById("abrirGuardados");
  const btnCerrarPanel = panel?.querySelector(".drawer-close");
  const btnGuardar = document.getElementById("guardarPresupuesto");
  const btnComoNuevo = document.getElementById("guardarComoNuevo");
  const estado = document.getElementById("estadoGuardado");
  if (!panel || !lista || !btnGuardar) return;

  const abrirPanel = () => {
    pintar();
    if (!panel.open) panel.showModal();
  };
  const cerrarPanel = () => {
    if (panel.open) panel.close();
  };

  let actualId = null; // presupuesto abierto (si se abrió uno guardado)
  let instantanea = JSON.stringify(leer()); // para detectar cambios sin guardar

  const hayCambios = () => JSON.stringify(leer()) !== instantanea;
  const avisar = (texto) => {
    if (estado) estado.textContent = texto;
  };

  function pintar() {
    const guardados = leerLista(tipo).sort((a, b) =>
      b.actualizado.localeCompare(a.actualizado),
    );

    // Si el abierto se borró desde otra pestaña, deja de estar abierto.
    if (actualId && !guardados.some((p) => p.id === actualId)) actualId = null;

    contadores.forEach((c) => (c.textContent = String(guardados.length)));
    if (btnAbrirPanel) {
      btnAbrirPanel.setAttribute(
        "aria-label",
        `Presupuestos guardados (${guardados.length})`,
      );
    }
    if (vacio) vacio.hidden = guardados.length > 0;
    lista.hidden = guardados.length === 0;

    lista.innerHTML = "";
    guardados.forEach((p) => {
      const li = document.createElement("li");
      li.className = "saved-item";
      if (p.id === actualId) li.classList.add("is-open");

      const info = document.createElement("div");
      info.className = "saved-info";
      const nombre = document.createElement("span");
      nombre.className = "saved-name";
      nombre.textContent = p.nombre;
      const meta = document.createElement("span");
      meta.className = "saved-meta";
      // resumen.texto (si lo da la calculadora) o, por defecto, el precio por niño.
      meta.textContent =
        `${p.resumen?.texto ?? `${euros(p.resumen?.precioPorNino)} por niño`} · ` +
        `guardado el ${fechaHora(p.actualizado)}` +
        (p.id === actualId ? " · abierto ahora" : "");
      info.append(nombre, meta);

      const acciones = document.createElement("div");
      acciones.className = "saved-actions";
      const abrir = document.createElement("button");
      abrir.type = "button";
      abrir.className = "btn";
      abrir.textContent = "Abrir";
      abrir.setAttribute("aria-label", `Abrir «${p.nombre}»`);
      abrir.addEventListener("click", () => abrirPresupuesto(p.id));
      const borrar = document.createElement("button");
      borrar.type = "button";
      borrar.className = "btn btn--danger";
      borrar.textContent = "Eliminar";
      borrar.setAttribute("aria-label", `Eliminar «${p.nombre}»`);
      borrar.addEventListener("click", () => eliminarPresupuesto(p.id));
      acciones.append(abrir, borrar);

      li.append(info, acciones);
      lista.appendChild(li);
    });

    btnGuardar.textContent = actualId ? "Guardar cambios" : "Guardar presupuesto";
    if (btnComoNuevo) btnComoNuevo.hidden = !actualId;
  }

  function guardar(comoNuevo) {
    const datos = leer();
    const ahora = new Date().toISOString();
    const nombre =
      (datos.nombre || "").trim() ||
      `${nombrePorDefecto} del ${new Date().toLocaleDateString("es-ES")}`;

    const guardados = leerLista(tipo);
    let item =
      !comoNuevo && actualId ? guardados.find((p) => p.id === actualId) : null;
    if (item) {
      Object.assign(item, { nombre, datos, resumen: resumen(), actualizado: ahora });
    } else {
      item = {
        v: VERSION,
        id: nuevoId(),
        nombre,
        datos,
        resumen: resumen(),
        creado: ahora,
        actualizado: ahora,
      };
      guardados.push(item);
    }

    try {
      escribirLista(tipo, guardados);
    } catch {
      avisar(
        "No se ha podido guardar: este navegador no permite guardar datos (¿ventana privada o almacenamiento lleno?).",
      );
      return;
    }

    actualId = item.id;
    instantanea = JSON.stringify(datos);
    pintar();
    avisar(`Guardado como «${nombre}». Lo encontrarás en «Guardados», arriba a la izquierda.`);
  }

  function abrirPresupuesto(id) {
    const item = leerLista(tipo).find((p) => p.id === id);
    if (!item) return pintar();
    if (
      hayCambios() &&
      !window.confirm(
        "El presupuesto que tienes en pantalla tiene cambios sin guardar. ¿Abrir el otro de todas formas?",
      )
    ) {
      return;
    }

    escribir(item.datos);
    actualId = id;
    instantanea = JSON.stringify(leer());
    pintar();
    cerrarPanel();
    avisar(`Abierto «${item.nombre}». Los cambios se guardan con «Guardar cambios».`);
    document.getElementById("contenido")?.scrollIntoView({ block: "start" });
  }

  function eliminarPresupuesto(id) {
    const guardados = leerLista(tipo);
    const item = guardados.find((p) => p.id === id);
    if (!item) return pintar();
    if (!window.confirm(`¿Eliminar «${item.nombre}»? No se puede deshacer.`)) return;

    try {
      escribirLista(tipo, guardados.filter((p) => p.id !== id));
    } catch {
      avisar("No se ha podido eliminar.");
      return;
    }
    if (actualId === id) actualId = null;
    pintar();
    avisar(`Eliminado «${item.nombre}».`);
  }

  btnGuardar.addEventListener("click", () => guardar(false));
  btnComoNuevo?.addEventListener("click", () => guardar(true));

  // Panel lateral: se abre desde la barra superior y se cierra con la ✕,
  // con Esc (lo hace el propio <dialog>) o pulsando fuera de la columna.
  btnAbrirPanel?.addEventListener("click", abrirPanel);
  btnCerrarPanel?.addEventListener("click", cerrarPanel);
  panel.addEventListener("click", (e) => {
    if (e.target === panel) cerrarPanel(); // clic en el fondo oscuro
  });

  // Mantener la lista al día si se guarda desde otra pestaña.
  window.addEventListener("storage", (e) => {
    if (e.key === clave(tipo)) pintar();
  });

  pintar();
}
