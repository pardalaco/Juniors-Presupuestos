# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Static multi-page web app (Spanish UI) for calculating budgets of youth-group activities: **excursiones** (day trips), **campamentos** (camps) and **merchandising** (ordering and selling T-shirts etc.), each with PDF export via `jspdf`. No backend, no framework, no linter; tests with Vitest. All UI text, identifiers and comments are in Spanish — keep it that way.

## Commands

- `npm run dev` — Vite dev server (http://localhost:5173/Juniors-Presupuestos/)
- `npm run build` — build to `dist/`
- `npm run preview` — serve the built `dist/`
- `npm run build-deploy` — run the tests, build and publish `dist/` to GitHub Pages (`gh-pages` branch). Note: `npm run deploy` only publishes the existing `dist/` without rebuilding or testing.
- `npm test` — run all tests once (Vitest); `npm run test:watch` to re-run on changes; `npx vitest run tests/pdf.test.js` for one file, `-t "<name>"` for one test.
- A Husky `pre-push` hook ([.husky/pre-push](.husky/pre-push)) runs `npm test` and cancels the push if anything fails (`git push --no-verify` skips it). Hooks are installed by the `prepare` script on `npm install`.

The pages import `jspdf` as a bare module specifier, so they must be served through Vite; opening the HTML files directly in a browser does not work.

Human-facing documentation (Spanish) lives in [docs/](docs/README.md): user guide, formulas with worked examples (`calculos.md`), architecture, development and tests. When a formula, a calculator, a command or the tests change, update the matching doc — `docs/calculos.md` examples must match the expected values in `tests/`.

## Tests

Tests live in [tests/](tests/) (config: [vitest.config.js](vitest.config.js); sample data and helpers in [tests/helpers.js](tests/helpers.js)):
- `campamento` / `excursion` / `merchandising` / `formato` — the pure models and `euros()`. When a formula changes, update the expected values here.
- `pdf.test.js` — builds every PDF in Node. Text is only readable when generated **without** fonts (Helvetica); `textoPDF(doc, page)` reads `doc.internal.pages` and un-escapes `€` and parentheses. With fonts it only checks the PDF is valid, embeds the TTF and has the same page count.
- `guardados.test.js` — runs in jsdom (`// @vitest-environment jsdom`), stubbing `showModal`/`close`/`scrollIntoView`.
- `estructura.test.js` — static checks: every `getElementById` id used by a calculator's scripts exists in its HTML, tour steps are 1..n with title and text, each page is in `vite.config.js` and linked from `index.html`.

## Architecture

- Four HTML entry points at the repo root: `index.html` (landing), `calculadora_excursiones.html`, `calculadora_campamento.html`, `calculadora_merchandising.html`. **Adding a new page requires registering it in `build.rollupOptions.input` in [vite.config.js](vite.config.js)**, otherwise it won't be in the build. `base` is `/Juniors-Presupuestos/` for GitHub Pages.
- Each calculator folder in `src/` (`campamento/`, `excursiones/`, `merchandising/`) has the same split:
  - `modelo*.js` — **single source of truth for the math**. `leerDatos*()` reads the form (empty → 0); `calcular*(datos)` is pure and returns every number. Both the page and the PDF use it, so they always agree. Change formulas here only.
  - `calcula*.js` — page script: calls the model on `change` and writes results into DOM elements by `id`.
  - `pdf*.js` — pure PDF content builder (`crearPDF*(datos, resultado, fecha, fuentes)`), no DOM access, so it can be run in Node.
  - `generate*PDF.js` — binds `#generatePDF`: reads the form, runs the model, loads fonts, builds and saves.
  Excursiones and merchandising keep their editable lists in the page script and expose them for the PDF button (`window.activities`; `window.articulos` and `window.gastos`). Merchandising renders one card per article and uses event delegation on `#listaArticulos` (`data-field` / `data-action`) instead of inline handlers.
- [src/shared/pdfKit.js](src/shared/pdfKit.js) holds the shared PDF layout (header, key-figure cards, `tabla()` and bulleted `lista()` sections that keep together across pages, footer/page numbers, `euros()` formatter that always groups thousands). [src/shared/pdfFonts.js](src/shared/pdfFonts.js) loads the Atkinson Hyperlegible TTFs in [src/assets/fonts/](src/assets/fonts/) (OFL) to embed in the PDF; without them it falls back to Helvetica, whose `€` some viewers render overlapping the next character.
- PDF tables have a "Cálculo" column: it must show the actual operation with the real figures (e.g. `750 € ÷ 35 niños`, `100 × 8 € a niños`), never a generic description; leave it empty for fixed amounts.
- To preview a PDF without a browser: copy `src/` to a temp dir with a `{"type":"module"}` package.json (the repo is `"type": "commonjs"`), call `crearPDF*` from a Node script, `doc.output("arraybuffer")` to a file, and render it with `sips -s format png file.pdf --out file.png` (first page only; use `doc.deletePage(1)` to see page 2).
- Because the scripts are modules, anything called from inline HTML handlers must be attached to `window` explicitly: campamento uses `onchange="calculate()"` on its inputs (hence `window.calculate`); excursiones renders activity rows with inline `onchange`/`onclick` calling `window.updateActivity` / `window.removeActivity`.
- `calculaCampamento.js` references `themeToggle` without declaring it — it relies on the browser's implicit global for the element with `id="themeToggle"`.
- Theme toggle logic (`setTheme`/`initializeTheme`/`toggleTheme`, persisted in `localStorage["siteTheme"]`) is duplicated in each calculator script and inline in `index.html`; each page also has a tiny inline script right after `<body>` that applies the saved theme early to avoid a flash. The toggle's label is the button's last `<span>`. Dark mode is `body[data-theme="dark"]` overriding CSS tokens from `:root` in the single shared [styles.css](styles.css).
- [src/shared/ui.js](src/shared/ui.js) is loaded by both calculators: it replays the highlighter animation on the element marked `data-live-price` when its text changes, mirrors that value into `[data-mirror="<id>"]` (the fixed mobile `.price-bar`), and hides the bar while the results panel `#cuenta` is visible.
- [src/shared/tutorial.js](src/shared/tutorial.js) is a short guided tour, shown automatically on the first visit to each calculator (`localStorage["tutorialVisto:<page>"]`) and relaunched with `#tourButton`. Steps are declared in the HTML, not in JS: `body[data-tour-page]` plus `data-tour="<n>"`, `data-tour-title`, `data-tour-text` on the sections. The landing page has no tour.
- [src/shared/guardados.js](src/shared/guardados.js) saves budgets in the browser only (`localStorage["presupuestosGuardados:<tipo>"]`, versioned entries) — there is deliberately no backend or database. Each `calcula*.js` calls `registrarGuardado({ tipo, leer, escribir, resumen })`; the saved `datos` are exactly what `leerDatos*()` returns, and `escribir` maps those keys back to input `id`s (they match, except `nombre` and excursiones' `actividades`). Adding a form field means it is saved automatically, but check `escribir` restores it. UI: `#guardados` is a `<dialog>` styled as a left-side drawer, opened with `#abrirGuardados` (topbar, left; `.saved-count` badges show the count) and closed with `.drawer-close`, Esc or a backdrop click; `#guardarPresupuesto` / `#guardarComoNuevo` / `#estadoGuardado` live in the results panel. On mobile the topbar brand collapses to a home icon (`.brand-icon`) so all buttons fit.
- [src/shared/formato.js](src/shared/formato.js) has the shared `euros()` formatter (re-exported by `pdfKit.js`).
- Calculator inputs start empty (placeholder `0`) — there are no example values. Calculation and PDF code must treat empty fields as 0 and guard divisions by `ninos`/`dias`.
- Fonts are self-hosted via `@fontsource-variable/*` packages imported at the top of `styles.css` (Bricolage Grotesque for display/large numbers, Atkinson Hyperlegible Next for body/forms). Don't switch to a Google Fonts `<link>`.

## Calculation semantics worth knowing

- **Excursiones**: each activity has `mode` `total` | `porPersona` (× all people) | `porNino` (× children). Price per child = `max(0, gastosTotal − aportePersonal) / ninos`, where `aportePersonal` is what staff (educadores, preeducadores, otros) pay.
- **Campamento**: when `tipoCoste` is `noche`, lodging is charged for `dias − 1` nights while food is charged for all `dias`. Staff cost the same as a child; the difference between that and what each staff role pays is spread across the children, plus transport/material per child and a per-child `margen`.
- **Merchandising** is a forecast made before ordering: `vendidasNinos`/`vendidasColab` are *expected* sales, so all UI/PDF wording must say so ("ventas previstas", "beneficio estimado", "sobrarían"), never "vendidas". Per article, `costePedido = pedidas × coste`, `ingresos = vendidasNinos × precioNinos + vendidasColab × precioColab`; overall `beneficio = ingresos − costePedido − otrosGastos`, where `otrosGastos` is the sum of the `gastos` list (`{nombre, importe}`: shipping, design…). `normalizarGastos()` also accepts the old saved format (a single `otrosGastos` number). "Ganancia por unidad" is `precio − coste` and its % is over cost; `margenVentas` is `beneficio / ingresos`. `minimoVender` uses the article's average selling price (child price if nothing sold yet). `beneficioSiSeVendenTodas` assumes the unsold units go at the child price.
- Money inputs in merchandising use `step="any"` so the spinner arrows move by 1 € while decimals can still be typed.
