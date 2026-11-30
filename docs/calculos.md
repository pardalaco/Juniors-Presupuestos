# Cálculos

Las fórmulas viven en un único sitio por calculadora, el **modelo**
(`src/<calculadora>/modelo*.js`). La página y el PDF usan el mismo modelo, así
que siempre muestran las mismas cifras. Los ejemplos de este documento son los
mismos que comprueban los tests ([tests.md](tests.md)).

Reglas comunes:

- Un campo vacío cuenta como **0**.
- Cuando hay que dividir entre niños o días y son 0, el resultado es 0 (nunca
  `NaN` ni `Infinity`).
- Los importes se muestran redondeados a céntimos, con punto de miles
  (`13.630,85 €`).

---

## Excursión

`src/excursiones/modeloExcursion.js`

### Datos

- `ninos`; personal por grupo (`educadores`, `preeducadores`, `otros`), cada
  uno con lo que **aporta** cada persona.
- Gastos: `{ nombre, precio, modo }`, con `modo` = `total`, `porPersona` o
  `porNino`.

### Fórmulas

```
personal       = educadores + preeducadores + otros
totalPersonas  = niños + personal
aportePersonal = Σ (aporta cada uno × personas del grupo)

total de un gasto:
  total       → precio
  porPersona  → precio × totalPersonas
  porNino     → precio × niños

gastosTotal    = Σ total de cada gasto
precioPorNino  = max(0, gastosTotal − aportePersonal) ÷ niños
```

Si el personal aporta más de lo que cuestan los gastos, los niños pagan 0.

### Desglose «de dónde sale» (por niño)

Cada gasto se convierte en lo que le toca a una persona, y se añade la parte
del personal:

```
total       → precio ÷ totalPersonas
porPersona  → precio
porNino     → precio

costePorPersona = Σ lo que toca por persona de los gastos total y porPersona
partePersonal   = (costePorPersona × personal − aportePersonal) ÷ niños
```

La suma de las filas más `partePersonal` es exactamente `precioPorNino`.

### Ejemplo

40 niños, 12 educadores que aportan 5 € y 3 preeducadores que no aportan.
Gastos: autobús 450 € (total), museo 5 € por persona y taller 3 € por niño.

| Concepto | Cálculo | Total |
|---|---|---|
| Autobús | importe total | 450 € |
| Museo | 5 € × 55 personas | 275 € |
| Taller | 3 € × 40 niños | 120 € |
| **Gastos** | | **845 €** |
| Aporte del personal | 5 € × 12 | 60 € |
| **Precio por niño** | (845 € − 60 €) ÷ 40 | **19,63 €** (19,625) |

---

## Campamento

`src/campamento/modeloCampamento.js`

### Datos

`dias`, `ninos`, coste de estancia por persona (`costeDia`) cobrado por **día**
o por **noche**, `precioComida` por persona y día, `margen` por niño, personal
por grupo (educadores, preeducadores, cocina) con lo que **paga** cada persona
por todo el campamento, y `autobus`, `material`, `furgoneta`, `gasolina` como
importes totales.

### Fórmulas

```
diasEstancia   = días            (si se cobra por día)
               = max(0, días − 1) (si se cobra por noche: la última no cuenta)

estanciaComida = costeDia × diasEstancia + precioComida × días   ← por persona
costePersonaDia = estanciaComida ÷ días

Cada persona del personal cuesta lo mismo que un niño (estanciaComida).
Lo que no cubre con su pago lo reparten los niños:

subvencionPersonal = Σ (estanciaComida − paga cada uno) × personas del grupo

Por niño:
  estancia y comida    = estanciaComida
  autobús              = autobús ÷ niños
  material             = material ÷ niños
  furgoneta y gasolina = (furgoneta + gasolina) ÷ niños
  parte del personal   = subvencionPersonal ÷ niños
  margen               = margen

precioPorNino    = suma de lo anterior, redondeada a céntimos
presupuestoTotal = precioPorNino × niños + Σ (paga cada uno × personas)
```

Si un grupo del personal paga más de lo que cuesta, su parte es negativa y
abarata el precio de los niños.

### Coste del campamento por conceptos

```
estancia   = costeDia × diasEstancia × totalPersonas
comida     = precioComida × días × totalPersonas
transporte = autobús + furgoneta + gasolina
material   = material
margen     = margen × niños
costeTotal = suma de lo anterior
```

`presupuestoTotal` (lo que pagan entre todos) y `costeTotal` (lo que cuesta)
son la misma cantidad salvo el redondeo del precio por niño a céntimos: como
mucho medio céntimo por niño. El PDF lo explica con una nota cuando difieren.

### Ejemplo

9 días cobrando por día, 35 niños, estancia 11 €, comida 8 €, margen 20 €;
13 educadores que pagan 100 €, 7 preeducadores que pagan 150 € y 6 de cocina
que no pagan; autobús 750 €, material 850 €, furgoneta 750 €, gasolina 150 €.

| Por niño | Cálculo | Importe |
|---|---|---|
| Estancia y comida | 11 € × 9 + 8 € × 9 | 171 € |
| Autobús | 750 € ÷ 35 | 21,43 € |
| Material | 850 € ÷ 35 | 24,29 € |
| Furgoneta y gasolina | (750 € + 150 €) ÷ 35 | 25,71 € |
| Parte del personal | ((171 − 100) × 13 + (171 − 150) × 7 + (171 − 0) × 6) ÷ 35 = 2.096 € ÷ 35 | 59,89 € |
| Margen | | 20 € |
| **Precio por niño** | | **322,31 €** |

- Presupuesto total: 322,31 € × 35 + 100 € × 13 + 150 € × 7 = **13.630,85 €**
- Coste por conceptos: 6.039 + 4.392 + 1.650 + 850 + 700 = **13.631 €**
  (0,15 € de diferencia por redondeo).

---

## Merchandising

`src/merchandising/modeloMerchandising.js`

Es una **previsión** antes de hacer el pedido: las unidades «vendidas» son
las que se **prevé** vender. Por eso la web y el PDF hablan de *ventas
previstas*, *beneficio estimado* y unidades que *sobrarían*.

### Datos

- Artículos: `pedidas`, `coste` por unidad, `precioNinos` y `vendidasNinos`,
  `precioColab` y `vendidasColab`.
- Otros gastos del pedido: lista de `{ nombre, importe }` (envío, diseño…).

### Fórmulas por artículo

```
costePedido   = pedidas × coste
ingresos      = vendidasNinos × precioNinos + vendidasColab × precioColab
beneficio     = ingresos − costePedido

ganancia por unidad = precio − coste          (a niños y a colaboradores)
% sobre el coste    = (precio − coste) ÷ coste × 100

sobrarían      = max(0, pedidas − vendidas)
coste de las que sobrarían = sobrarían × coste

precioMedio    = ingresos ÷ vendidas (o precioNinos si no hay ventas previstas)
minimoVender   = ⌈ costePedido ÷ precioMedio ⌉   ← para cubrir lo que cuesta
```

Si las ventas previstas superan las pedidas, se avisa.

### Fórmulas del total

```
otrosGastos  = Σ importe de los otros gastos
costeTotal   = Σ costePedido + otrosGastos      ← lo que hay que pagar
beneficio    = Σ ingresos − costeTotal          ← beneficio estimado
margenVentas = beneficio ÷ ingresos × 100       ← % de lo ingresado
beneficio si se vendieran todas = beneficio + Σ (sobrarían × precioNinos)
```

### Ejemplo

150 camisetas a 5 €; se prevé vender 100 a niños a 8 € y 20 a colaboradores
a 6 €.

| Concepto | Cálculo | Importe |
|---|---|---|
| Pedido | 150 × 5 € | 750 € |
| Ingresos previstos | 100 × 8 € + 20 × 6 € | 920 € |
| **Beneficio estimado** | 920 € − 750 € | **170 €** |
| Ganancia por unidad | 8 € − 5 € a niños; 6 € − 5 € a colaboradores | +3 € (60 %); +1 € (20 %) |
| Mínimo a vender | 750 € ÷ (920 € ÷ 120) = 97,8 | 98 camisetas |
| Sobrarían | 150 − 120 | 30 (cuestan 150 €) |
| Si se vendieran todas | 170 € + 30 × 8 € | 410 € |
