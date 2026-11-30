# Arquitectura

Web estática multipágina: HTML, CSS y JavaScript (módulos ES) sin framework,
empaquetada con Vite. No hay servidor ni base de datos.

## Estructura

```
index.html                       Portada con las tres calculadoras
calculadora_campamento.html      Una página por calculadora
calculadora_excursiones.html
calculadora_merchandising.html
styles.css                       Todos los estilos (tokens, modo oscuro, PDF no)
vite.config.js                   Build: base /Juniors-Presupuestos/ y las 4 páginas
vitest.config.js                 Configuración de los tests

src/
  campamento/                    Una carpeta por calculadora, mismas 4 piezas:
    modeloCampamento.js            · modelo: lee el formulario y calcula
    calculaCampamento.js           · página: pinta los resultados
    pdfCampamento.js               · contenido del PDF
    generateCampamentoPDF.js       · botón «Descargar PDF»
  excursiones/                   (modeloExcursion, calculaExcursiones, …)
  merchandising/                 (modeloMerchandising, calculaMerchandising, …)
  shared/
    formato.js                   euros(): formato de importes
    pdfKit.js                    Maquetación común de los PDF
    pdfFonts.js                  Carga de las fuentes TTF para el PDF
    guardados.js                 Guardar/abrir presupuestos (localStorage)
    tutorial.js                  Guía de primeros pasos
    ui.js                        Animación del resultado y barra del móvil
  assets/fonts/                  Atkinson Hyperlegible (TTF + licencia OFL)

tests/                           Tests (ver tests.md)
.husky/pre-push                  Ejecuta los tests antes de cada push
```

## Las cuatro piezas de cada calculadora

```
            ┌──────────────────────────┐
 formulario │ modelo*.js               │
 ─────────► │ leerDatos*()  → datos    │
            │ calcular*(datos) → r     │  ← funciones puras: aquí están
            └─────┬──────────────┬─────┘    todas las fórmulas
                  │              │
        cambio en │              │ «Descargar PDF»
        un campo  ▼              ▼
     calcula*.js            generate*PDF.js
     escribe r en el DOM    carga fuentes → pdf*.js → doc.save()
     (por id)                               (crearPDF*(datos, r, fecha, fuentes))
```

- **`modelo*.js`**: única fuente de verdad de los cálculos. `leerDatos*()` lee
  el formulario (vacío → 0) y `calcular*()` es una función pura que devuelve
  todas las cifras. Una fórmula se cambia **solo aquí**; la página y el PDF lo
  heredan.
- **`calcula*.js`**: script de la página. Recalcula en cada evento `change` y
  escribe los resultados en elementos con `id`. También registra el guardado
  y el cambio de tema.
- **`pdf*.js`**: construye el PDF a partir de `datos` y `r`, **sin tocar el
  DOM**, para que pueda ejecutarse en Node (los tests lo hacen).
- **`generate*PDF.js`**: conecta el botón `#generatePDF`.

Particularidades:

- **Campamento** usa `onchange="calculate()"` en el HTML, por eso
  `calculate` se expone en `window`. `calculaCampamento.js` usa `themeToggle`
  sin declararlo (variable global implícita del navegador para el elemento
  con ese `id`).
- **Excursión** y **merchandising** mantienen listas editables en el script de
  la página y las exponen al botón del PDF: `window.activities`,
  `window.articulos` y `window.gastos`. Merchandising pinta una tarjeta por
  artículo y usa delegación de eventos (`data-field`, `data-action`) en lugar
  de manejadores en el HTML.

## Módulos compartidos

### `pdfKit.js` y `pdfFonts.js`

`crearDocumento({ fuentes })` devuelve las piezas con las que se maquetan
todos los PDF (A4, mm):

| Pieza | Qué hace |
|---|---|
| `cabecera()` | Tipo, título, detalles y fecha; guarda el texto de la cabecera de continuación de las páginas siguientes |
| `resumen()` | Tres tarjetas con las cifras clave (`marker` = fosforito, `pine` = verde, `plain`) |
| `tabla()` | Sección con título, explicación y tabla con ajuste de línea; se mide entera y, si cabe en una página nueva pero no en la actual, salta completa |
| `lista()` | Sección con viñetas, misma regla de salto |
| `nota()` | Aclaración en cursiva bajo la tabla anterior |
| `pies()` | Pie con enlace a la web y «Página X de Y» en todas las páginas |

La columna **Cálculo** de las tablas muestra la operación con las cifras
reales (`750 € ÷ 35 niños`), nunca una descripción; se deja vacía para
importes fijos.

`pdfFonts.js` descarga una vez los TTF de Atkinson Hyperlegible y los pasa en
base64. Sin ellos el PDF usa Helvetica, cuyo `€` algunos visores dibujan
pegado al texto siguiente.

### `guardados.js`

`registrarGuardado({ tipo, nombrePorDefecto, leer, escribir, resumen })`:

- `leer()` devuelve los datos del formulario (lo mismo que `leerDatos*()`);
  eso es lo que se guarda.
- `escribir(datos)` rellena el formulario y recalcula. Las claves coinciden
  con los `id` de los campos, salvo `nombre` y las listas.
- `resumen()` da el texto que se ve en la lista de guardados.

La interfaz es un `<dialog id="guardados">` lateral que se abre con
`#abrirGuardados`; los botones de guardar están en el panel del resultado.

### `tutorial.js`

La guía se declara en el HTML, no en JavaScript:

```html
<body data-tour-page="campamento">
<section data-tour="1" data-tour-title="Datos generales" data-tour-text="…">
```

Se muestra sola la primera vez y se relanza con `#tourButton`.

### `ui.js`

Repite la animación del fosforito cuando cambia el elemento marcado con
`data-live-price`, copia su valor en `[data-mirror="<id>"]` (barra fija del
móvil) y oculta esa barra cuando el panel `#cuenta` está a la vista.

## Datos en el navegador (`localStorage`)

| Clave | Contenido |
|---|---|
| `siteTheme` | `"light"` o `"dark"` (la web empieza en claro) |
| `tutorialVisto:<página>` | `"1"` cuando se ha visto u omitido la guía |
| `presupuestosGuardados:<tipo>` | Lista de presupuestos (`campamento`, `excursion`, `merchandising`), con versión, nombre, datos, resumen y fechas |

## Estilos

`styles.css` define los colores como variables en `:root` y las redefine en
`body[data-theme="dark"]`. Estética de «libreta de cuentas»: papel
cuadriculado, tinta azul y fosforito amarillo solo para la cifra principal.
Tipografías autoalojadas con `@fontsource-variable`: Bricolage Grotesque
(títulos y cifras grandes) y Atkinson Hyperlegible Next (textos y
formularios).

## Cómo añadir…

### Un campo a una calculadora

1. Añádelo al HTML con su `id` y `<label for>`.
2. Léelo en `leerDatos*()` y úsalo en `calcular*()`.
3. Muéstralo en `calcula*.js` y, si procede, en `pdf*.js`.
4. Comprueba que `escribir()` del guardado lo restaura (si su clave coincide
   con el `id`, ya lo hace).
5. Añade o ajusta los tests del modelo.

### Una calculadora nueva

1. Crea `calculadora_<nombre>.html` copiando la estructura de otra (cabecera,
   `<dialog id="guardados">`, panel `#cuenta`, barra del móvil y scripts).
2. Crea `src/<nombre>/` con las cuatro piezas.
3. Regístrala en `build.rollupOptions.input` de `vite.config.js` (si no, no
   entra en la build) y enlázala desde `index.html`.
4. Declara los pasos de la guía con `data-tour`.
5. Añade sus tests y súmala a la lista de `tests/estructura.test.js`.
