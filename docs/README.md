# Documentación de Presupuestos Juniors

Presupuestos Juniors es una web estática para calcular presupuestos de las
actividades del grupo: **excursiones**, **campamentos** y **merchandising**.
Cada calculadora muestra el resultado al momento, permite guardar los
presupuestos en el navegador y genera un PDF listo para presentar.

Web publicada: <https://pardalaco.github.io/Juniors-Presupuestos/>

## Índice

| Documento | Para quién | Qué contiene |
|---|---|---|
| [Guía de uso](uso.md) | Quien usa la web | Cómo funciona cada calculadora, guardar, el PDF y la guía integrada |
| [Cálculos](calculos.md) | Quien revisa las cuentas | Las fórmulas de cada calculadora, con ejemplos resueltos |
| [Arquitectura](arquitectura.md) | Quien toca el código | Estructura de archivos, flujo de datos y módulos compartidos |
| [Desarrollo](desarrollo.md) | Quien toca el código | Instalación, comandos, despliegue y convenciones |
| [Tests](tests.md) | Quien toca el código | Qué comprueban los tests y el hook que los ejecuta antes de cada push |

## En dos líneas

- Sin servidor ni base de datos: todo se calcula en el navegador y los
  presupuestos guardados viven en el `localStorage` de cada dispositivo.
- Hecho con HTML, CSS y JavaScript sin framework, empaquetado con
  [Vite](https://vite.dev/); los PDF se generan con
  [jsPDF](https://github.com/parallax/jsPDF) y los tests usan
  [Vitest](https://vitest.dev/).
