# Dirección de arte del portal («Marfil y bosque»)

Lote P0.1 de `docs/plan-portal-premium.md`. Es la vara para todo lo que se agrega al portal (`/<idioma>/propiedades/`): si
una pieza nueva no entra en esto, se cambia la pieza o se cambia este documento primero. Los tokens viven en `.pp`
(`components/portal/portal.css`); este texto dice qué significan y cuándo se usan.

## 1. Referencias (en palabras, sin copiar a nadie)

- **Maqueta de arquitecto:** papel marfil, madera clara, verdes apagados, sombra suave y corta. Nada brilla de más.
- **Revista de arquitectura impresa:** títulos serif grandes y aireados, columnas angostas, cifras tabulares, pies de foto en
  versalitas chicas.
- **Instrumento de precisión:** reglas, cotas y etiquetas finas en bronce; el plano es un dibujo técnico, no un ícono.
- **Lo que no somos:** ni el portal de avisos de siempre (grilla gris, banners, rojo de oferta) ni un videojuego (neón,
  partículas, rebotes). Ningún nombre, marca ni gráfica de un portal o programa real.

## 2. Color

| Token | Uso |
|---|---|
| `--pp-bg` marfil | Fondo de página. |
| `--pp-paper` | Tarjetas, paneles, el buscador. |
| `--pp-sand` / `--pp-sand-2` | Superficies de segundo plano, placeholders de foto. |
| `--pp-ink` / `--pp-ink-2` / `--pp-muted` | Texto: título, cuerpo, secundario (todos AA sobre marfil). |
| `--pp-forest` | **El único acento sólido por pantalla** (la acción principal). Con una subasta al lado, el visor va con `primary={false}`. |
| `--pp-forest-deep` / `-night` | Bandas oscuras (inmobiliarias, pie). |
| `--pp-bronze` / `--pp-bronze-ink` | Detalles: cotas, reglas, numeración, sellos. Texto solo con `-ink`. |
| `--pp-terra` / `--pp-terra-ink` | **Solo lo que está en vivo** (subastas). |

Las fotos de los avisos tienen el mismo etalonado («look» `portal` del motor 3D, `createEngine(…, 'portal')`): sol bajo y
cálido, verdes salvia, cielo de la paleta. El tour 360 queda con el look `classic`.

## 3. Movimiento

Un sistema chico, no efectos sueltos. Solo se animan `transform`, `opacity` y `clip-path`; los cambios de color de un hover
son la única excepción. Con movimiento reducido, todo aparece en su lugar final y nada late.

| Token | Valor | Para qué |
|---|---|---|
| `--pp-t-micro` | 120 ms | Apretar, activar, el tinte de un hover. |
| `--pp-t-ui` | 240 ms | Chips, menús, una tarjeta que se levanta. |
| `--pp-t-reveal` | 480 ms | Un bloque que entra en pantalla. |
| `--pp-t-scene` | 900 ms | Una foto o un mapa que se abre, la portada. |
| `--pp-ease` | expo out | Lo que llega. |
| `--pp-ease-soft` | suave | Hover y cambios de estado. |
| `--pp-ease-model` | in-out lento | La maqueta y la cámara: nunca para la interfaz. |
| `--pp-stagger` | 50 ms | Entre elementos de una misma lista (tope: 8 elementos, después entran juntos). |

Reglas:

1. **Entrar una vez.** Una sección se anima la primera vez que se ve y queda quieta; los bucles solo corren mientras se ven
   (`components/motion/idle.ts`).
2. **Movimiento con sentido.** Los títulos se revelan por líneas (`Occult`), las listas llegan escalonadas (`Reveal`), las cotas y
   los planos se dibujan (`DrawLine`), los números que informan corren (`CountUp`). Nada se mueve solo para decorar.
3. **Nada espera al movimiento.** El texto existe desde el HTML; la animación arranca desde un estado visible para lectores
   de pantalla y para quien no tiene JavaScript.
4. **Distancias cortas:** 12–24 px de recorrido, escalas de 0,98 a 1. La maqueta y la cámara son las únicas que viajan lejos.

## 4. Sombras, radios y capas

- Sombras: `--pp-shadow-sm` (chips, controles), `--pp-shadow` (tarjeta en reposo), `--pp-shadow-lg` (tarjeta activa, paneles
  que flotan), `--pp-shadow-float` (lo que se separa del papel: el buscador sobre la portada, un aviso emergente). Siempre
  tinta o bosque, nunca negro puro.
- Radios: píldora para chips y botones; `--pp-radius-sm` (12) para campos y controles; `--pp-radius` (20) para tarjetas;
  `--pp-radius-lg` (28) para escenarios (visor, mapa, portada).
- Capas: `--pp-z-sticky` (20) barras pegadas dentro de una sección, `--pp-z-header` (40) cabecera, `--pp-z-overlay` (50) paneles
  y diálogos, `--pp-z-toast` (60) avisos y el salto al contenido.

## 5. Micro-tipografía

- Instrument Serif para títulos (`.pp-h1`, `.pp-h2`, `.pp-title`), `text-wrap: balance`, interletra −1,5 %. La palabra que
  importa va en itálica (`<em>`), una por título.
- Geist para todo lo demás. Cifras con `font-variant-numeric: tabular-nums` donde se comparan (precios, m², relojes).
- Rótulos de sección en versalitas chicas con número en bronce (`01`, `02`…), como un índice de revista.
- Precios: moneda chica y separada, el número grande; nunca un precio de Eclipse en el portal (los montos son de los avisos
  ficticios, con «Demo»).

## 6. Fotos

Cada foto se dibuja con `Still` (`components/portal/Still.tsx`): `srcset` (640/1280; la portada 800/1400/2400), `sizes` según
dónde se dibuja y, mientras carga, su placeholder borroso embebido (`lib/homes/stills.json`, 24 px). Las genera
`node scripts/homes-stills.mjs`.

## 7. Storyboard de la portada (lo que la ola 1 lleva a la pantalla)

| Momento | Qué se ve | Movimiento |
|---|---|---|
| 0 | Marfil, el título ya legible. | — |
| 0–900 ms | La foto de la portada se abre desde el centro (`clip-path`) sobre su placeholder; el título revela su segunda línea. | `--pp-t-scene`, `--pp-ease` |
| 300–780 ms | El buscador flota hacia arriba 16 px y aparece; sus pestañas llegan escalonadas. | `--pp-t-reveal`, `--pp-stagger` |
| Al bajar | Cada sección entra una vez: rótulo, título por líneas, contenido escalonado. Las cifras de la banda corren. | `Reveal`, `Occult`, `CountUp` |
| Mapa | Las calles se dibujan, después los pines caen en orden. | `DrawLine`, `--pp-stagger` |
| Tramo D | La portada pasa a ser la maqueta de Lumen en 3D (scroll world, §4.4 del plan). | `--pp-ease-model` |

Con movimiento reducido: el cuadro final de cada momento, sin transiciones.

## 7 bis. Íconos y controles

- Íconos: los del portal (`components/portal/glyphs.tsx`), nunca de una librería. Trazo de 1,5 px, puntas y uniones redondas,
  2 px de aire en la grilla de 24; dibujo de arquitecto, no de app. Un ícono que dice algo solo lleva texto al lado o un
  `aria-label` en su botón.
- Una elección entre pocas opciones es un `Segmented`; una lista, un `Listbox`. Ningún `<select>` nativo en el portal.
- Lo que se guarda o se borra se puede deshacer, y lo que se guarda queda en el dispositivo.

## 7 ter. Cargas y datos en movimiento (tramo C)

| Pieza | Qué se ve | Regla |
|---|---|---|
| Primera visita | El logo se arma (240 ms el cuadro, el techo desde la cumbrera, el sol, la luna que lo cubre) y el telón sube con `--pp-ease-model`; la portada se abre debajo. | Tope 1,2 s; una vez por pestaña; nunca con movimiento reducido. |
| Resultados | Las tarjetas llegan desde el mapa (40 px y 0,94 de escala) después de que caen los pines. | Solo en escritorio, donde el mapa está al lado. |
| Buscador | «Conectando…» (punto bronce que late), el avatar llega y el saludo se piensa y se escribe. | Solo si entra desde abajo. |
| Inmobiliarias | Un sello que se estampa: entra grande y girado, baja con una curva que acelera. | Una vez. |
| Incluye | Cuatro mini láminas con un bucle corto cada una. | Solo mientras se ven. |
| Visor 3D | Plano → paredes → muebles → luz, cada etapa cuando el motor la termina. | Real, con 220 ms mínimos por etapa. |
| Subastas | Reloj en anillo, la oferta que entra desde abajo, los pasos que llegan en secuencia con su línea. | El anillo gira con `rotate`; terracota en los últimos 30 s. |

## 8. Medición

`node scripts/portal-perf.mjs` (con el sitio construido y servido en `:4173`) mide cada página en escritorio y en un Pixel 7
con red lenta y CPU 4× más lenta. Línea de base del tramo A (06/12/2026, servidor local sin compresión):

| Página | LCP escritorio | LCP Pixel 7 | CLS | JS | Imágenes (Pixel 7) |
|---|---|---|---|---|---|
| Portada | 120 ms (foto de la portada) | 2,1 s | 0 | 525 KB | 105 KB |
| Aviso (Aurora) | 92 ms | 2,0 s | 0 | 671 KB | 92 KB |
| Subastas | 108 ms | 1,3 s | 0 | 469 KB | 64 KB |

Con `srcset`, la portada en un celular baja 18 KB en vez de los 83 KB de antes. Tramo B (07/12/2026): mismo LCP (2,1–2,5 s
en el Pixel 7 entre corridas) y mismas imágenes en la portada (los cuadros del carrusel cargan a pedido); el aviso baja de 671 a
538 KB de JS al cambiar `CountUp` (GSAP) por `Tally`. Ningún tramo siguiente debería empeorar el
LCP del Pixel 7 en más de 10 % ni mover el CLS de 0 sin anotarlo acá.

Tramo C (10/12/2026), medido junto al tramo B en la misma máquina: sin compresión, Subastas en el Pixel 7 pasa de 1,5 a
1,8 s porque su CSS crece 11 KB (todo el portal comparte `portal.css`) y la primera pintura espera al CSS; portada y aviso
quedan igual (2,1–2,2 s y 2,0–2,5 s). **Con gzip, como sirven Pages y Hostinger**, los dos tramos dan lo mismo: portada
1,3 s, aviso 1,3–1,4 s, subastas 0,88 s (tramo B: 0,90–0,92 s), CLS 0. El JS de subastas queda en 468 KB (los datos de las
casas no entran: `formatMoney` está aparte). Desde ahora la regla del 10 % se mide con compresión, que es lo que ve un
visitante; el número sin comprimir se anota igual.
