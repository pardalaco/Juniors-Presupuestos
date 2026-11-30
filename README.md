# Presupuestos Juniors

Web para calcular presupuestos de las actividades del grupo: **excursiones**,
**campamentos** y **merchandising**. Rellenas los datos, el resultado se
recalcula al momento, puedes guardar los presupuestos en el navegador y
descargarlos en un PDF listo para presentar.

**Web:** <https://pardalaco.github.io/Juniors-Presupuestos/>

## Calculadoras

- **Excursión**: precio por niño a partir de los gastos (totales, por persona
  o por niño) descontando lo que aporta el personal.
- **Campamento**: precio por niño con estancia (por día o por noche), comida,
  transporte, material, margen y la parte del personal que no cubre su pago.
- **Merchandising**: previsión de lo que cuesta un pedido de camisetas,
  sudaderas, etc., lo que se ingresaría vendiéndolo a niños y colaboradores y
  el beneficio estimado.

## Empezar a desarrollar

Necesitas Node.js 22.12 o superior.

```bash
npm install      # dependencias + activa el hook de tests antes del push
npm run dev      # http://localhost:5173/Juniors-Presupuestos/
npm test         # tests
```

Publicar en GitHub Pages: `npm run build-deploy` (pasa los tests, compila y
publica).

## Documentación

Toda la documentación está en [`docs/`](docs/README.md):

- [Guía de uso](docs/uso.md)
- [Cálculos](docs/calculos.md): fórmulas de cada calculadora con ejemplos
- [Arquitectura](docs/arquitectura.md)
- [Desarrollo](docs/desarrollo.md): comandos, despliegue y convenciones
- [Tests](docs/tests.md)

## Licencia

© 2026 Daniel Rovira Martínez. Distribuido bajo la
[Apache License 2.0](LICENSE).
