# Tests

Los tests comprueban que todo se calcula correctamente antes de publicar
cambios. Están hechos con [Vitest](https://vitest.dev/) y se ejecutan solos
antes de cada `git push` gracias a [Husky](https://typicode.github.io/husky/).

## Ejecutarlos

```bash
npm test                              # todos, una vez
npm run test:watch                    # se repiten al guardar cambios
npx vitest run tests/pdf.test.js      # un solo archivo
npx vitest run -t "precio por niño"   # solo los tests cuyo nombre lo contenga
```

## Qué comprueban

| Archivo | Qué comprueba |
|---|---|
| `campamento.test.js` | Precio por niño (322,31 €), desglose por niño, coste por conceptos, modo «por noche», que las partes sumen el total, que los dos totales solo difieran por redondeo, formulario vacío y 0 niños |
| `excursion.test.js` | Total de cada gasto según cómo se cobra, precio por niño, parte del personal, que el desglose sume el precio, personal que aporta más que los gastos, sin personal |
| `merchandising.test.js` | El ejemplo de las camisetas (750 € de pedido, 920 € de ingresos, 170 € de beneficio, +3 € / 60 %, mínimo de 98), varios artículos y otros gastos, formato antiguo de los guardados, ventas previstas mayores que lo pedido, venta por debajo del coste |
| `formato.test.js` | `euros()`: miles, decimales, negativos, redondeo y valores no numéricos |
| `pdf.test.js` | Los tres PDF (ver abajo) y los nombres de archivo |
| `guardados.test.js` | Guardar, guardar cambios, guardar como uno nuevo, abrir, eliminar, confirmaciones, panel lateral, listas separadas por calculadora, datos corruptos, navegador sin permiso para guardar |
| `estructura.test.js` | Que el HTML y el código encajen (ver abajo) |

Los datos de ejemplo están en `tests/helpers.js` y coinciden con los de
[calculos.md](calculos.md).

### Los PDF

Los tests generan los PDF en Node, igual que la web (mismo modelo y misma
maquetación), y comprueban:

- que se generan con y sin la fuente incrustada;
- el número de páginas, y que una sección no se parte entre páginas
  (por ejemplo, «Quién paga» del campamento pasa entera a la página 2);
- que aparecen las cifras clave y los cálculos reales, como `750 € ÷ 35 niños`;
- que no quedan textos antiguos, como «Cómo se calcula» o, en merchandising,
  «Vendidas»;
- que nunca aparece `NaN`, `undefined` ni `Infinity`, tampoco con el
  formulario vacío.

El texto del PDF solo se puede leer cuando se genera **sin** la fuente
incrustada (Helvetica); `textoPDF(doc, página)` lo extrae. Con la fuente
Atkinson el texto queda codificado, así que en ese caso se comprueba que el
PDF es válido, que lleva la fuente dentro y que tiene las mismas páginas.

### La estructura de la web

`estructura.test.js` detecta los fallos que no dan error pero rompen la web
en silencio:

- cada `id` que usa el código de una calculadora existe en su página;
- los scripts que carga cada página existen;
- los pasos de la guía son 1, 2, 3… sin huecos y todos tienen título y texto;
- cada calculadora está en la build de Vite y enlazada desde la portada;
- las fuentes del PDF existen.

## Hook antes del push

[`.husky/pre-push`](../.husky/pre-push) ejecuta `npm test` antes de cada
`git push`. Si algún test falla, **el push se cancela** y se muestra qué ha
fallado.

- Se activa con `npm install` (script `prepare`), así que funciona en
  cualquier clon del repositorio.
- Para saltarlo en un caso excepcional: `git push --no-verify`.
- `npm run build-deploy` también pasa los tests antes de publicar.

## Cuando cambia una fórmula

1. Cambia la fórmula en el modelo (`src/<calculadora>/modelo*.js`).
2. Ejecuta `npm test`: fallarán los tests que esperaban el valor anterior.
3. Comprueba a mano que el nuevo valor es el correcto y actualiza lo esperado
   en el test (y el ejemplo de [calculos.md](calculos.md)).
