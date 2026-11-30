# Desarrollo

## Requisitos

- **Node.js 22.12 o superior** (lo exige Vitest 5; Vite 8 admite también
  20.19+).
- npm.

## Instalación

```bash
npm install
```

Además de instalar las dependencias, `npm install` ejecuta el script
`prepare`, que activa los hooks de Git de Husky (ver [tests.md](tests.md)).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en <http://localhost:5173/Juniors-Presupuestos/> |
| `npm run build` | Genera la web en `dist/` |
| `npm run preview` | Sirve `dist/` para revisarla antes de publicar |
| `npm test` | Ejecuta todos los tests una vez |
| `npm run test:watch` | Ejecuta los tests cada vez que guardas un cambio |
| `npm run build-deploy` | Tests → build → publica `dist/` en GitHub Pages |
| `npm run deploy` | Publica el `dist/` que ya exista, **sin** compilar ni pasar tests |

> Las páginas importan módulos de `node_modules` (jsPDF, fuentes), así que hay
> que abrirlas a través de Vite (`npm run dev` o `npm run preview`). Abrir el
> HTML directamente en el navegador no funciona.

## Despliegue

La web se publica en GitHub Pages, en la rama `gh-pages`, con
[gh-pages](https://www.npmjs.com/package/gh-pages):

```bash
npm run build-deploy
```

`vite.config.js` fija `base: "/Juniors-Presupuestos/"`, la ruta de GitHub
Pages. Si se publicara en otra ruta habría que cambiarla.

## Dependencias

| Paquete | Para qué |
|---|---|
| `jspdf` | Generar los PDF en el navegador |
| `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/atkinson-hyperlegible-next` | Tipografías de la web, autoalojadas |
| `vite` | Servidor de desarrollo y build |
| `vitest`, `jsdom` | Tests (jsdom simula el navegador para los tests de guardado) |
| `husky` | Hook de Git que pasa los tests antes de cada push |
| `gh-pages` | Publicar en GitHub Pages |

Las fuentes TTF del PDF (Atkinson Hyperlegible, licencia OFL) están en
`src/assets/fonts/`, porque jsPDF necesita TTF y los paquetes de fuentes solo
traen WOFF2.

## Convenciones

- **Todo en español**: textos de la interfaz, nombres de variables y
  comentarios.
- **Las fórmulas solo en los modelos** (`modelo*.js`). La página y el PDF no
  calculan por su cuenta.
- **Campos vacíos = 0** y nada de dividir entre cero: los modelos protegen las
  divisiones entre niños y días.
- **PDF**: la columna «Cálculo» muestra la operación con cifras reales; vacía
  si es un importe fijo.
- **Merchandising es una previsión**: decir «ventas previstas», «beneficio
  estimado», «sobrarían»; nunca «vendidas».
- **Importes de merchandising** con `step="any"`: las flechas suben y bajan
  1 € y se pueden escribir decimales.
- **Instalar siempre en local** (dependencias del proyecto, no globales).
- Antes de hacer push, los tests deben pasar (el hook lo comprueba).

Más detalle técnico en [arquitectura.md](arquitectura.md) y en
[`CLAUDE.md`](../CLAUDE.md).
