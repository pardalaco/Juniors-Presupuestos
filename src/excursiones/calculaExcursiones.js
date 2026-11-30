import { calcularExcursion, leerDatosExcursion } from "./modeloExcursion.js";
import { registrarGuardado } from "../shared/guardados.js";

// Para insertar texto del usuario dentro de un atributo HTML.
const escaparAtributo = (texto) =>
  String(texto)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");

// Se empieza con una fila vacía para que se vea dónde añadir los gastos.
const activities = [{ name: "", price: 0, mode: "total" }];

// Exponer activities para el PDF
window.activities = activities;

function formatCurrency(value) {
  return Math.round(value * 100) / 100 + "€";
}

function addActivity() {
  activities.push({ name: "", price: 0, mode: "total" });
  renderActivities();
  calculate();
}

function removeActivity(index) {
  activities.splice(index, 1);
  renderActivities();
  calculate();
}

function updateActivity(index, field, value) {
  if (field === "name") {
    activities[index].name = value;
  } else if (field === "price") {
    activities[index].price = parseFloat(value) || 0;
  } else if (field === "mode") {
    activities[index].mode = value;
  }
  calculate();
}

function renderActivities() {
  const body = document.getElementById("activityBody");
  body.innerHTML = "";
  activities.forEach((activity, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
            <td><input type="text" value="${escaparAtributo(activity.name)}" placeholder="Ej.: Autobús" aria-label="Nombre del gasto ${index + 1}" class="rol-input" onchange="updateActivity(${index}, 'name', this.value)" /></td>
            <td><input type="number" min="0" step="0.5" value="${activity.price || ""}" placeholder="0" aria-label="Precio del gasto ${index + 1} (€)" class="rol-input" onchange="updateActivity(${index}, 'price', this.value)" /></td>
            <td>
              <select aria-label="Cómo se cobra el gasto ${index + 1}" onchange="updateActivity(${index}, 'mode', this.value)">
                <option value="total" ${activity.mode === "total" ? "selected" : ""}>Total</option>
                <option value="porPersona" ${activity.mode === "porPersona" ? "selected" : ""}>Por persona</option>
                <option value="porNino" ${activity.mode === "porNino" ? "selected" : ""}>Por niño</option>
              </select>
            </td>
            <td><button type="button" class="button-secondary" aria-label="Eliminar el gasto ${index + 1}" onclick="removeActivity(${index})">Eliminar</button></td>
          `;
    body.appendChild(row);
  });
}

// "De dónde sale": cada gasto pasado a lo que toca por niño, más la parte
// del personal. Las filas suman el precio por niño (mismo criterio que el PDF).
function renderDesgloseNino(d, r) {
  const filas = r.actividades.map((a) => ({
    nombre: a.nombre,
    calculo:
      a.modo === "total"
        ? r.totalPersonas > 0
          ? `${a.precio}€ / ${r.totalPersonas} personas`
          : "Importe total entre todas las personas"
        : a.modo === "porPersona"
          ? "Por persona"
          : "Por niño",
    valor: a.porNino,
  }));

  if (r.hayPersonal) {
    const cpp = Math.round(r.costePorPersona * 100) / 100;
    const aporte = Math.round(r.aportePersonal * 100) / 100;
    filas.push({
      nombre: "Parte del personal",
      calculo: `(${cpp}€ × ${r.personal} personal − ${aporte}€ aporte) / ${d.ninos} niños`,
      valor: r.partePersonal,
    });
  }

  const dl = document.getElementById("desgloseNino");
  if (!dl) return;
  dl.innerHTML = "";

  const addRow = (nombre, calculo, valor, className) => {
    const row = document.createElement("div");
    if (className) row.className = className;
    const dt = document.createElement("dt");
    dt.textContent = nombre;
    if (calculo) {
      const small = document.createElement("small");
      small.textContent = calculo;
      dt.appendChild(small);
    }
    const dd = document.createElement("dd");
    dd.textContent = valor;
    row.append(dt, dd);
    dl.appendChild(row);
  };

  filas.forEach((f) => addRow(f.nombre, f.calculo, formatCurrency(f.valor)));
  addRow(
    "Total por niño",
    "",
    formatCurrency(r.precioPorNino),
    "ledger-total",
  );
}

function renderResumen(d, r) {
  const summaryBody = document.getElementById("summaryBody");
  summaryBody.innerHTML = "";

  const addRow = (nombre, calculo, total) => {
    const row = document.createElement("tr");
    const tdNombre = document.createElement("td");
    tdNombre.textContent = nombre;
    const tdCalculo = document.createElement("td");
    tdCalculo.style.textAlign = "right";
    tdCalculo.textContent = calculo;
    const tdTotal = document.createElement("td");
    tdTotal.style.textAlign = "right";
    tdTotal.textContent = formatCurrency(total);
    row.append(tdNombre, tdCalculo, tdTotal);
    summaryBody.appendChild(row);
  };

  r.actividades.forEach((a) => {
    const calculo =
      a.modo === "porPersona"
        ? `${a.precio}€ x ${r.totalPersonas}p`
        : a.modo === "porNino"
          ? `${a.precio}€ x ${d.ninos}n`
          : "";
    addRow(a.nombre, calculo, a.total);
  });
  addRow("Total", "", r.gastosTotal);
}

function calculate() {
  const d = leerDatosExcursion(activities);
  const r = calcularExcursion(d);

  document.getElementById("gastosTotal").textContent = formatCurrency(
    r.gastosTotal,
  );
  document.getElementById("aportePersonal").textContent = formatCurrency(
    r.aportePersonal,
  );
  document.getElementById("totalGrupo").textContent = formatCurrency(
    r.gastosTotal,
  );
  document.getElementById("precioPorNino").textContent = formatCurrency(
    r.precioPorNino,
  );
  document.getElementById("totalPersonas").textContent = r.totalPersonas;

  renderDesgloseNino(d, r);
  renderResumen(d, r);
}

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

function initializeTheme() {
  // Modo claro por defecto; solo oscuro si el usuario lo eligió antes.
  setTheme(localStorage.getItem("siteTheme") === "dark" ? "dark" : "light");
}

function toggleTheme() {
  const current = document.body.dataset.theme === "dark" ? "light" : "dark";
  setTheme(current);
}

if (themeToggle) {
  themeToggle.addEventListener("click", toggleTheme);
}

renderActivities();
initializeTheme();
calculate();

document.getElementById("ninos").addEventListener("change", calculate);
document.getElementById("educadores").addEventListener("change", calculate);
document.getElementById("pagoEducadores").addEventListener("change", calculate);
document.getElementById("preeducadores").addEventListener("change", calculate);
document
  .getElementById("pagoPreeducadores")
  .addEventListener("change", calculate);
document.getElementById("otros").addEventListener("change", calculate);
document.getElementById("pagoOtros").addEventListener("change", calculate);

document
  .getElementById("addActivityButton")
  .addEventListener("click", addActivity);

window.updateActivity = updateActivity;
window.removeActivity = removeActivity;
window.renderActivities = renderActivities;

// Guardar / abrir presupuestos en este navegador.
// Las claves de los datos coinciden con los id del formulario, salvo
// "nombre" y "actividades" (la lista de gastos).
const MODOS = ["total", "porPersona", "porNino"];

registrarGuardado({
  tipo: "excursion",
  nombrePorDefecto: "Excursión",
  leer: () => leerDatosExcursion(activities),
  escribir(datos) {
    for (const [clave, valor] of Object.entries(datos)) {
      if (clave === "actividades") continue;
      const campo = document.getElementById(
        clave === "nombre" ? "nombreExcursion" : clave,
      );
      if (!campo) continue;
      // Un 0 se deja vacío, como un formulario nuevo (placeholder "0").
      campo.value =
        typeof valor === "number" ? (valor ? String(valor) : "") : String(valor ?? "");
    }

    const guardadas = Array.isArray(datos.actividades) ? datos.actividades : [];
    activities.splice(
      0,
      activities.length,
      ...guardadas.map((a) => ({
        name: String(a?.name ?? ""),
        price: Number(a?.price) || 0,
        mode: MODOS.includes(a?.mode) ? a.mode : "total",
      })),
    );
    if (!activities.length) activities.push({ name: "", price: 0, mode: "total" });

    renderActivities();
    calculate();
  },
  resumen() {
    const r = calcularExcursion(leerDatosExcursion(activities));
    return { precioPorNino: r.precioPorNino, total: r.gastosTotal };
  },
});
