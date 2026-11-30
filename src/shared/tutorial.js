// Guía de uso corta para las calculadoras.
//
// Los pasos se declaran en el HTML:
//   <body data-tour-page="campamento">
//   <section data-tour="1" data-tour-title="…" data-tour-text="…">
// La tarjeta va siempre centrada abajo, en el mismo sitio en todos los pasos.
// Se muestra sola la primera vez que se entra en cada calculadora
// (localStorage "tutorialVisto:<página>") y se puede relanzar con #tourButton.

const page = document.body.dataset.tourPage;
const steps = [...document.querySelectorAll("[data-tour]")].sort(
  (a, b) => Number(a.dataset.tour) - Number(b.dataset.tour),
);

if (page && steps.length) setupTour();

function setupTour() {
  const storageKey = `tutorialVisto:${page}`;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");

  const overlay = document.createElement("div");
  overlay.className = "tour-overlay";

  const card = document.createElement("div");
  card.className = "tour-card";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "tour-title");
  card.setAttribute("aria-describedby", "tour-text");
  card.innerHTML = `
    <div class="tour-progress" aria-hidden="true">
      ${steps.map(() => "<span></span>").join("")}
    </div>
    <p class="tour-count" id="tour-count"></p>
    <h2 class="tour-title" id="tour-title"></h2>
    <p class="tour-text" id="tour-text"></p>
    <div class="tour-actions">
      <button type="button" class="btn tour-skip">Omitir guía</button>
      <div class="tour-nav">
        <button type="button" class="btn tour-prev">Atrás</button>
        <button type="button" class="btn btn--primary tour-next">Siguiente</button>
      </div>
    </div>`;

  const $ = (sel) => card.querySelector(sel);
  const prevBtn = $(".tour-prev");
  const nextBtn = $(".tour-next");

  let index = 0;
  let current = null;
  let inertEls = [];
  let returnFocus = null;

  function show(n) {
    index = n;
    current?.classList.remove("tour-target");
    current = steps[n];
    current.classList.add("tour-target");

    $("#tour-count").textContent = `Paso ${n + 1} de ${steps.length}`;
    card
      .querySelectorAll(".tour-progress span")
      .forEach((s, i) => s.classList.toggle("is-done", i <= n));
    $("#tour-title").textContent = current.dataset.tourTitle || "";
    $("#tour-text").textContent = current.dataset.tourText || "";
    prevBtn.hidden = n === 0;
    nextBtn.textContent = n === steps.length - 1 ? "Entendido" : "Siguiente";

    current.scrollIntoView({
      block: "start",
      behavior: reduceMotion?.matches ? "auto" : "smooth",
    });
    nextBtn.focus({ preventScroll: true });
  }

  function start() {
    if (card.isConnected) return;
    returnFocus = document.activeElement;
    // Todo lo demás queda inactivo mientras dura la guía.
    inertEls = [...document.body.children].filter(
      (el) => el.tagName !== "SCRIPT" && !el.inert,
    );
    inertEls.forEach((el) => (el.inert = true));
    document.body.append(overlay, card);
    document.addEventListener("keydown", onKey);
    show(0);
  }

  function end() {
    current?.classList.remove("tour-target");
    current = null;
    overlay.remove();
    card.remove();
    inertEls.forEach((el) => (el.inert = false));
    document.removeEventListener("keydown", onKey);
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      /* sin almacenamiento: se volverá a mostrar la próxima vez */
    }
    returnFocus?.focus?.({ preventScroll: true });
  }

  function onKey(e) {
    if (e.key === "Escape") end();
    else if (e.key === "ArrowRight" && index < steps.length - 1) show(index + 1);
    else if (e.key === "ArrowLeft" && index > 0) show(index - 1);
  }

  $(".tour-skip").addEventListener("click", end);
  prevBtn.addEventListener("click", () => show(index - 1));
  nextBtn.addEventListener("click", () =>
    index < steps.length - 1 ? show(index + 1) : end(),
  );

  document.getElementById("tourButton")?.addEventListener("click", start);

  let visto = false;
  try {
    visto = localStorage.getItem(storageKey) === "1";
  } catch {
    visto = false;
  }
  if (!visto) start();
}
