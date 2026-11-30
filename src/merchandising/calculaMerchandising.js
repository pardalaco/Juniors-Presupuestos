import {
  articuloVacio,
  calcularMerchandising,
  gastoVacio,
  leerDatosMerchandising,
  normalizarGastos,
} from "./modeloMerchandising.js";
import { euros } from "../shared/formato.js";
import { registrarGuardado } from "../shared/guardados.js";

// Se empieza con un artículo y un gasto vacíos para que se vea qué rellenar.
const articulos = [articuloVacio()];
const gastos = [gastoVacio()];

// Exponer las listas para el PDF.
window.articulos = articulos;
window.gastos = gastos;

const leerDatos = () => leerDatosMerchandising(articulos, gastos);

const CAMPOS_TEXTO = ["nombre"];
const CAMPOS_ENTEROS = ["pedidas", "vendidasNinos", "vendidasColab"];

const lista = document.getElementById("listaArticulos");
const porcentaje = (n) => `${Math.round(n)} %`;

// ------------------------------------------------------------------
// Lista de artículos (tarjetas)
// ------------------------------------------------------------------

function renderArticulos() {
  lista.innerHTML = "";
  articulos.forEach((articulo, i) => {
    const n = i + 1;
    const id = (campo) => `a${i}-${campo}`;
    const li = document.createElement("li");
    li.className = "article";
    li.dataset.index = String(i);
    // El esqueleto no lleva datos del usuario; los valores se asignan después.
    li.innerHTML = `
      <div class="article-head">
        <div class="field article-name-field">
          <label for="${id("nombre")}">Artículo ${n}</label>
          <input type="text" id="${id("nombre")}" data-field="nombre" placeholder="Ej.: Camiseta" autocomplete="off" />
        </div>
        <button type="button" class="btn btn--danger" data-action="eliminar" aria-label="Eliminar el artículo ${n}">Eliminar</button>
      </div>
      <div class="fields article-fields">
        <div class="field">
          <label for="${id("pedidas")}">Unidades pedidas</label>
          <input type="number" id="${id("pedidas")}" data-field="pedidas" min="0" step="1" placeholder="0" />
        </div>
        <div class="field">
          <label for="${id("coste")}">Coste por unidad (€)</label>
          <input type="number" id="${id("coste")}" data-field="coste" min="0" step="any" placeholder="0" />
        </div>
      </div>
      <div class="staff article-sales">
        <div class="staff-head" aria-hidden="true">
          <span></span><span>Precio de venta (€)</span><span>Ventas previstas</span>
        </div>
        <div class="staff-row">
          <span class="staff-role">Niños</span>
          <input type="number" data-field="precioNinos" min="0" step="any" placeholder="0" aria-label="Precio de venta a niños del artículo ${n} (€)" />
          <input type="number" data-field="vendidasNinos" min="0" step="1" placeholder="0" aria-label="Ventas previstas a niños del artículo ${n}" />
        </div>
        <div class="staff-row">
          <span class="staff-role">Colaboradores</span>
          <input type="number" data-field="precioColab" min="0" step="any" placeholder="0" aria-label="Precio de venta a colaboradores del artículo ${n} (€)" />
          <input type="number" data-field="vendidasColab" min="0" step="1" placeholder="0" aria-label="Ventas previstas a colaboradores del artículo ${n}" />
        </div>
      </div>
      <p class="article-summary"></p>
      <p class="article-warning" role="alert" hidden></p>`;

    li.querySelectorAll("[data-field]").forEach((input) => {
      const valor = articulo[input.dataset.field];
      // Un 0 se deja vacío, como un formulario nuevo (placeholder "0").
      input.value = typeof valor === "number" ? (valor ? String(valor) : "") : valor;
    });
    lista.appendChild(li);
  });
}

lista.addEventListener("change", (e) => {
  const input = e.target.closest("[data-field]");
  const li = e.target.closest(".article");
  if (!input || !li) return;
  const articulo = articulos[Number(li.dataset.index)];
  const campo = input.dataset.field;
  articulo[campo] = CAMPOS_TEXTO.includes(campo)
    ? input.value
    : CAMPOS_ENTEROS.includes(campo)
      ? parseInt(input.value) || 0
      : parseFloat(input.value) || 0;
  calculate();
});

lista.addEventListener("click", (e) => {
  const boton = e.target.closest('[data-action="eliminar"]');
  const li = e.target.closest(".article");
  if (!boton || !li) return;
  articulos.splice(Number(li.dataset.index), 1);
  if (!articulos.length) articulos.push(articuloVacio());
  renderArticulos();
  calculate();
});

document.getElementById("anadirArticulo").addEventListener("click", () => {
  articulos.push(articuloVacio());
  renderArticulos();
  calculate();
  lista.lastElementChild?.querySelector("input")?.focus();
});

// ------------------------------------------------------------------
// Otros gastos del pedido (envío, diseño…): concepto + importe
// ------------------------------------------------------------------

const listaGastos = document.getElementById("listaGastos");

function renderGastos() {
  listaGastos.innerHTML = "";
  gastos.forEach((gasto, i) => {
    const n = i + 1;
    const li = document.createElement("li");
    li.className = "expense";
    li.dataset.index = String(i);
    // El esqueleto no lleva datos del usuario; los valores se asignan después.
    li.innerHTML = `
      <div class="field">
        <label for="g${i}-nombre">Concepto</label>
        <input type="text" id="g${i}-nombre" data-field="nombre" placeholder="Ej.: Envío" autocomplete="off" />
      </div>
      <div class="field expense-amount">
        <label for="g${i}-importe">Importe (€)</label>
        <input type="number" id="g${i}-importe" data-field="importe" min="0" step="any" placeholder="0" />
      </div>
      <button type="button" class="btn btn--danger" data-action="eliminar" aria-label="Eliminar el gasto ${n}">Eliminar</button>`;
    li.querySelector('[data-field="nombre"]').value = gasto.nombre;
    li.querySelector('[data-field="importe"]').value = gasto.importe ? String(gasto.importe) : "";
    listaGastos.appendChild(li);
  });
}

listaGastos.addEventListener("change", (e) => {
  const input = e.target.closest("[data-field]");
  const li = e.target.closest(".expense");
  if (!input || !li) return;
  const gasto = gastos[Number(li.dataset.index)];
  gasto[input.dataset.field] =
    input.dataset.field === "nombre" ? input.value : parseFloat(input.value) || 0;
  calculate();
});

listaGastos.addEventListener("click", (e) => {
  const boton = e.target.closest('[data-action="eliminar"]');
  const li = e.target.closest(".expense");
  if (!boton || !li) return;
  gastos.splice(Number(li.dataset.index), 1);
  if (!gastos.length) gastos.push(gastoVacio());
  renderGastos();
  calculate();
});

document.getElementById("anadirGasto").addEventListener("click", () => {
  gastos.push(gastoVacio());
  renderGastos();
  calculate();
  listaGastos.lastElementChild?.querySelector("input")?.focus();
});

/** Texto bajo cada tarjeta: ganancia por unidad y mínimo a vender. */
function resumenArticulo(a) {
  const ganancia = (g, pct, quien) => {
    if (g < 0) return `se pierden ${euros(-g)} por cada venta a ${quien}`;
    const extra = pct === null ? "" : ` (${porcentaje(pct)} sobre el coste)`;
    return `${euros(g)} por cada venta a ${quien}${extra}`;
  };

  const partes = [];
  if (a.coste > 0 && (a.precioNinos > 0 || a.precioColab > 0)) {
    const ventas = [];
    if (a.precioNinos > 0) ventas.push(ganancia(a.gananciaNinos, a.pctNinos, "niños"));
    if (a.precioColab > 0) ventas.push(ganancia(a.gananciaColab, a.pctColab, "colaboradores"));
    partes.push(`Ganancia: ${ventas.join("; ")}.`);
  }
  if (a.costePedido > 0 && a.minimoVender !== null) {
    partes.push(
      a.minimoVender > a.pedidas
        ? "Ni vendiendo todas se cubriría lo que cuesta el pedido."
        : `Para cubrir lo que cuesta hay que vender al menos ${a.minimoVender} de ${a.pedidas}.`,
    );
  }
  return partes.join(" ");
}

// ------------------------------------------------------------------
// Resultados
// ------------------------------------------------------------------

const setText = (id, texto) => {
  document.getElementById(id).textContent = texto;
};

function renderDesglose(r) {
  const body = document.getElementById("summaryBody");
  body.innerHTML = "";

  const fila = (celdas) => {
    const tr = document.createElement("tr");
    celdas.forEach((c) => {
      const td = document.createElement("td");
      td.textContent = c.texto;
      if (c.negativo) td.classList.add("is-negative");
      tr.appendChild(td);
    });
    body.appendChild(tr);
  };

  r.articulos.forEach((a) =>
    fila([
      { texto: a.nombre },
      { texto: `${a.vendidas} de ${a.pedidas}` },
      { texto: euros(a.costePedido) },
      { texto: euros(a.ingresos) },
      { texto: euros(a.beneficio), negativo: a.beneficio < 0 },
    ]),
  );
  r.gastos
    .filter((g) => g.importe !== 0)
    .forEach((g) =>
      fila([
        { texto: g.nombre },
        { texto: "" },
        { texto: euros(g.importe) },
        { texto: "" },
        { texto: euros(-g.importe), negativo: g.importe > 0 },
      ]),
    );
  fila([
    { texto: "Total" },
    { texto: `${r.unidadesVendidas} de ${r.unidadesPedidas}` },
    { texto: euros(r.costeTotal) },
    { texto: euros(r.ingresos) },
    { texto: euros(r.beneficio), negativo: r.beneficio < 0 },
  ]);
}

function calculate() {
  const d = leerDatos();
  const r = calcularMerchandising(d);

  const beneficio = document.getElementById("beneficio");
  beneficio.textContent = euros(r.beneficio);
  beneficio.classList.toggle("is-negative", r.beneficio < 0);

  setText(
    "margenTexto",
    r.beneficio < 0
      ? "Con esta previsión se perdería dinero."
      : r.margenVentas !== null
        ? `Sería el ${porcentaje(r.margenVentas)} de lo que se ingrese.`
        : "Es una estimación: se actualiza al cambiar cualquier dato.",
  );

  setText("ingresos", euros(r.ingresos));
  setText("costePedido", euros(-r.costePedido));
  setText("otrosGastosRes", euros(-r.otrosGastos));
  setText("beneficioLedger", euros(r.beneficio));
  setText("unidadesPedidas", String(r.unidadesPedidas));
  setText("unidadesVendidas", String(r.unidadesVendidas));
  setText("sinVender", String(r.sinVender));
  setText("costeSinVender", euros(r.costeSinVender));
  setText("beneficioMax", euros(r.beneficioSiSeVendenTodas));
  setText("costeTotal", euros(r.costeTotal));

  // Resumen y avisos de cada tarjeta (sin volver a pintarlas: no se pierde el foco).
  r.articulos.forEach((a, i) => {
    const li = lista.children[i];
    if (!li) return;
    li.querySelector(".article-summary").textContent = resumenArticulo(a);
    const aviso = li.querySelector(".article-warning");
    aviso.hidden = a.vendidasDeMas === 0;
    aviso.textContent = aviso.hidden
      ? ""
      : `Prevés vender ${a.vendidas} pero solo pedís ${a.pedidas}. Revisa las cantidades.`;
  });

  renderDesglose(r);
}

// ------------------------------------------------------------------
// Tema claro / oscuro (igual que en las otras calculadoras)
// ------------------------------------------------------------------

const themeToggle = document.getElementById("themeToggle");

function setTheme(theme) {
  const themeLabel = themeToggle?.querySelector("span:last-child");
  if (theme === "dark") {
    document.body.dataset.theme = "dark";
    if (themeLabel) themeLabel.textContent = "Modo claro";
  } else {
    document.body.removeAttribute("data-theme");
    if (themeLabel) themeLabel.textContent = "Modo oscuro";
  }
  localStorage.setItem("siteTheme", theme);
}

themeToggle?.addEventListener("click", () =>
  setTheme(document.body.dataset.theme === "dark" ? "light" : "dark"),
);
// Modo claro por defecto; solo oscuro si el usuario lo eligió antes.
setTheme(localStorage.getItem("siteTheme") === "dark" ? "dark" : "light");

renderArticulos();
renderGastos();
calculate();

// ------------------------------------------------------------------
// Guardar / abrir presupuestos en este navegador
// ------------------------------------------------------------------

registrarGuardado({
  tipo: "merchandising",
  nombrePorDefecto: "Merchandising",
  leer: leerDatos,
  escribir(datos) {
    document.getElementById("nombreMerchandising").value = String(datos.nombre ?? "");

    // Acepta también el formato antiguo (un solo importe en "otrosGastos").
    gastos.splice(0, gastos.length, ...normalizarGastos(datos));
    if (!gastos.length) gastos.push(gastoVacio());

    const guardados = Array.isArray(datos.articulos) ? datos.articulos : [];
    articulos.splice(
      0,
      articulos.length,
      ...guardados.map((a) => {
        const limpio = articuloVacio();
        for (const campo of Object.keys(limpio)) {
          limpio[campo] = CAMPOS_TEXTO.includes(campo)
            ? String(a?.[campo] ?? "")
            : Number(a?.[campo]) || 0;
        }
        return limpio;
      }),
    );
    if (!articulos.length) articulos.push(articuloVacio());

    renderArticulos();
    renderGastos();
    calculate();
  },
  resumen() {
    const r = calcularMerchandising(leerDatos());
    return { texto: `${euros(r.beneficio)} de beneficio estimado`, beneficio: r.beneficio };
  },
});
