/**
 * 1234.5 → "1.234,50 €"; 13630.85 → "13.630,85 €"; 25 → "25 €".
 * Siempre con punto de miles (también en cifras de 4 dígitos) para que
 * las columnas se lean igual; se hace a mano para no depender del navegador.
 */
export function euros(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const signo = v < 0 ? "-" : "";
  const [ent, dec] = Math.abs(v).toFixed(2).split(".");
  const miles = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${signo}${miles}${dec === "00" ? "" : "," + dec} €`;
}
