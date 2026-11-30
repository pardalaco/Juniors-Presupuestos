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
            <td><input type="text" value="${activity.name}" placeholder="Ej.: Autobús" aria-label="Nombre del gasto ${index + 1}" class="rol-input" onchange="updateActivity(${index}, 'name', this.value)" /></td>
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

// Desglose del precio por niño (mismo criterio que el PDF):
// cada gasto se pasa a "lo que toca por persona" y el personal se reparte
// entre los niños: (coste por persona × personal − aporte) / niños.
// La suma de las filas es igual a (gastos − aporte) / niños.
function renderDesgloseNino({
  ninos,
  totalPersonas,
  personal,
  aportePersonal,
  costePorNino,
}) {
  const filas = [];
  let costePorPersona = 0;

  activities.forEach((activity) => {
    const nombre = activity.name || "Nueva actividad";
    let valor = 0;
    let calculo = "";

    if (activity.mode === "total") {
      valor = totalPersonas > 0 ? activity.price / totalPersonas : 0;
      costePorPersona += valor;
      calculo =
        totalPersonas > 0
          ? `${activity.price}€ / ${totalPersonas} personas`
          : "Importe total entre todas las personas";
    } else if (activity.mode === "porPersona") {
      valor = activity.price;
      costePorPersona += valor;
      calculo = "Por persona";
    } else if (activity.mode === "porNino") {
      valor = activity.price;
      calculo = "Por niño";
    }

    filas.push({ nombre, calculo, valor });
  });

  if (personal > 0 || aportePersonal > 0) {
    const costePersonal =
      ninos > 0 ? (costePorPersona * personal - aportePersonal) / ninos : 0;
    const cpp = Math.round(costePorPersona * 100) / 100;
    filas.push({
      nombre: "Parte del personal",
      calculo: `(${cpp}€ × ${personal} personal − ${Math.round(aportePersonal * 100) / 100}€ aporte) / ${ninos} niños`,
      valor: costePersonal,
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
  addRow("Total por niño", "", formatCurrency(costePorNino), "ledger-total");
}

function calculate() {
  const ninos = parseInt(document.getElementById("ninos").value) || 0;
  const educadores = parseInt(document.getElementById("educadores").value) || 0;
  const preeducadores =
    parseInt(document.getElementById("preeducadores").value) || 0;
  const otros = parseInt(document.getElementById("otros").value) || 0;

  const pagoEducadores =
    parseFloat(document.getElementById("pagoEducadores").value) || 0;
  const pagoPreeducadores =
    parseFloat(document.getElementById("pagoPreeducadores").value) || 0;
  const pagoOtros = parseFloat(document.getElementById("pagoOtros").value) || 0;
  const pagoEducadoresTotal = pagoEducadores * educadores;
  const pagoPreeducadoresTotal = pagoPreeducadores * preeducadores;
  const pagoOtrosTotal = pagoOtros * otros;
  const totalPersonas = ninos + educadores + preeducadores + otros;

  const gastosTotal = activities.reduce((sum, activity) => {
    let base = activity.price;
    if (activity.mode === "porPersona") {
      base = activity.price * totalPersonas;
    } else if (activity.mode === "porNino") {
      base = activity.price * ninos;
    }
    return sum + base;
  }, 0);
  const aportePersonal =
    pagoEducadoresTotal + pagoPreeducadoresTotal + pagoOtrosTotal;
  const totalGrupo = gastosTotal;
  const costePorNino =
    ninos > 0 ? Math.max(0, totalGrupo - aportePersonal) / ninos : 0;

  document.getElementById("gastosTotal").textContent =
    formatCurrency(gastosTotal);
  document.getElementById("aportePersonal").textContent =
    formatCurrency(aportePersonal);
  document.getElementById("totalGrupo").textContent =
    formatCurrency(totalGrupo);
  document.getElementById("precioPorNino").textContent =
    formatCurrency(costePorNino);
  document.getElementById("totalPersonas").textContent = totalPersonas;

  renderDesgloseNino({
    ninos,
    totalPersonas,
    personal: educadores + preeducadores + otros,
    aportePersonal,
    costePorNino,
  });

  const filas = document.querySelectorAll("#activityBody tr");

  const summary = [];

  filas.forEach((fila) => {
    const inputName = fila.querySelector('input[type="text"]');
    const inputPrice = fila.querySelector('input[type="number"]');
    const selectMode = fila.querySelector("select");

    const price = parseFloat(inputPrice.value) || 0;
    let total = 0;
    if (selectMode.value === "total") {
      total = price;
    } else if (selectMode.value === "porPersona") {
      total = price * totalPersonas;
    } else if (selectMode.value === "porNino") {
      total = price * ninos;
    }

    if (inputName && inputPrice && selectMode) {
      summary.push({
        name: inputName.value || "Nueva Actividad",
        price: price,
        mode: selectMode.value,
        total: total,
      });
    }
  });

  summary.push({
    name: "Total",
    total: gastosTotal,
  });

  const summaryBody = document.getElementById("summaryBody");
  summaryBody.innerHTML = "";
  summary.forEach((item) => {
    const row = document.createElement("tr");

    if (item.mode === "porPersona") {
      row.innerHTML = `
            <td>${item.name}</td>
            <td style="text-align: right">${item.price}€ x ${totalPersonas}p</td>
            <td style="text-align: right">${item.total}€</td>
          `;
    } else if (item.mode === "porNino") {
      row.innerHTML = `
            <td>${item.name}</td>
            <td style="text-align: right">${item.price}€ x ${ninos}n</td>
            <td style="text-align: right">${item.total}€</td>
          `;
    } else {
      row.innerHTML = `
            <td>${item.name}</td>
            <td style="text-align: right"></td>
            <td style="text-align: right">${item.total}€</td>
          `;
    }

    summaryBody.appendChild(row);
  });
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
