// Comportamiento visual compartido por las calculadoras.
// - Repite el trazo del fosforito cuando cambia el precio por niño.
// - Copia el precio en la barra fija del móvil ([data-mirror="<id>"]).
// - Oculta esa barra mientras "la cuenta" está a la vista.

const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");

document.querySelectorAll("[data-live-price]").forEach((el) => {
  const mirrors = document.querySelectorAll(`[data-mirror="${el.id}"]`);
  let last = el.textContent;

  const sync = () => mirrors.forEach((m) => (m.textContent = el.textContent));
  sync();

  new MutationObserver(() => {
    sync();
    if (el.textContent === last) return;
    last = el.textContent;
    if (reduceMotion?.matches) return;
    el.classList.remove("is-updated");
    void el.offsetWidth; // reinicia la animación
    el.classList.add("is-updated");
  }).observe(el, { childList: true, characterData: true, subtree: true });
});

const priceBar = document.querySelector(".price-bar");
const tally = document.getElementById("cuenta");

if (priceBar) {
  document.body.classList.add("has-price-bar");
  if (tally && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      priceBar.classList.toggle("is-hidden", entry.isIntersecting);
      priceBar.inert = entry.isIntersecting;
    }).observe(tally);
  }
}
