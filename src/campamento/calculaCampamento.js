import {
  calcularCampamento,
  leerDatosCampamento,
  redondear,
} from "./modeloCampamento.js";
import { registrarGuardado } from "../shared/guardados.js";

const euros = (n) => redondear(n) + "€";
const setText = (id, texto) => {
  document.getElementById(id).textContent = texto;
};

function calculate() {
  const d = leerDatosCampamento();
  const r = calcularCampamento(d);

  const strDiasNoches = d.tipoCoste === "noche" ? "noches" : "días";
  setText(
    "labelCosteDia",
    `Coste ${d.tipoCoste === "noche" ? "noche" : "día"}/persona (€)`,
  );

  // Panel "la cuenta"
  setText("costoPersonaDia", euros(r.costePersonaDia));
  setText("estanciaComida", euros(r.porNino.estanciaComida));
  setText("costAutobus", euros(r.porNino.autobus));
  setText("costMaterial", euros(r.porNino.material));
  setText("costFurgoneta", euros(r.porNino.furgoneta));
  setText("costEducadores", euros(r.porNino.personal));
  setText("costMargen", euros(r.porNino.margen));
  setText("totalPersonas", r.totalPersonas);
  setText("precioTotal", r.precioPorNino + "€");
  setText(
    "presupuestoTotal",
    r.presupuestoTotal.toLocaleString("es-ES") + "€",
  );

  // Tabla "Desglose del presupuesto"
  const c = r.conceptos;
  const summary = [
    {
      concepto: "Estancia Total",
      calculo: `${d.costeDia}€ x ${r.diasEstancia} ${strDiasNoches} x ${r.totalPersonas} personas`,
      total: c.estancia,
      id: "estanciaTotal",
    },
    {
      concepto: "Comida Total",
      calculo: `${d.precioComida}€ x ${d.dias} días x ${r.totalPersonas} personas`,
      total: c.comida,
      id: "comidaTotal",
    },
    {
      concepto: "Transporte (Autobús + Furgoneta + Gasolina)",
      calculo: `${d.autobus}€ + ${d.furgoneta}€ + ${d.gasolina}€`,
      total: c.transporte,
      id: "transporteTotal",
    },
    {
      concepto: "Material",
      calculo: `${d.material}€`,
      total: c.material,
      id: "materialTotal",
    },
    {
      concepto: "Margen Total",
      calculo: `${d.margen}€ x ${d.ninos} niños`,
      total: c.margen,
      id: "margenTotal",
    },
  ];

  let html = "";
  summary.forEach((item) => {
    html += `<tr>
        <td>${item.concepto}</td>
        <td>${item.calculo}</td>
        <td style="text-align: right;" id="${item.id}">${item.total}€</td>
      </tr>`;
  });
  html += `<tr>
      <td>Total del campamento</td>
      <td></td>
      <td style="text-align: right;" id="costeTotalCampamento">${r.costeTotal}€</td>
    </tr>`;

  document.getElementById("summaryBody").innerHTML = html;
}

// Exponer la función calculate al scope global para que funcione con onchange
window.calculate = calculate;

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

initializeTheme();
calculate();

// Guardar / abrir presupuestos en este navegador.
// Las claves de los datos coinciden con los id del formulario, salvo "nombre".
registrarGuardado({
  tipo: "campamento",
  nombrePorDefecto: "Campamento",
  leer: leerDatosCampamento,
  escribir(datos) {
    for (const [clave, valor] of Object.entries(datos)) {
      const campo = document.getElementById(
        clave === "nombre" ? "nombreCampamento" : clave,
      );
      if (!campo) continue;
      // Un 0 se deja vacío, como un formulario nuevo (placeholder "0").
      campo.value =
        typeof valor === "number" ? (valor ? String(valor) : "") : String(valor ?? "");
    }
    const tipoCoste = document.getElementById("tipoCoste");
    if (!tipoCoste.value) tipoCoste.value = "dia";
    calculate();
  },
  resumen() {
    const r = calcularCampamento(leerDatosCampamento());
    return { precioPorNino: r.precioPorNino, total: r.presupuestoTotal };
  },
});
