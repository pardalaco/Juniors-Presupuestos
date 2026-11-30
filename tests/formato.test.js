import { describe, expect, it } from "vitest";
import { euros } from "../src/shared/formato.js";

describe("euros()", () => {
  it.each([
    [0, "0 €"],
    [25, "25 €"],
    [1300, "1.300 €"], // siempre con punto de miles, también con 4 cifras
    [1234.5, "1.234,50 €"],
    [13630.85, "13.630,85 €"],
    [1000000, "1.000.000 €"],
    [0.15, "0,15 €"],
    [-40, "-40 €"],
    [-1310.5, "-1.310,50 €"],
  ])("%s → %s", (valor, esperado) => {
    expect(euros(valor)).toBe(esperado);
  });

  it("redondea a céntimos", () => {
    expect(euros(19.625)).toBe("19,63 €");
    expect(euros(21.428571)).toBe("21,43 €");
  });

  it("trata lo que no es un número como 0", () => {
    expect(euros(undefined)).toBe("0 €");
    expect(euros(NaN)).toBe("0 €");
    expect(euros("abc")).toBe("0 €");
  });
});
