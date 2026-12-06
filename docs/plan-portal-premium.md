# Portal premium: crítica UX/UI y plan por olas (fase P)

Plan P0, para aprobar por Ignacio (06/12/2026). Pedido: que el portal de propiedades (`/<idioma>/propiedades/`, sus avisos y
subastas) sea estéticamente más premium y distinto, con motion graphics, cargas animadas por sección, gamificación y un
«scroll world», revisando y haciendo propio cada componente. Parte del rediseño «Marfil y bosque» (PR #11) y no lo tira: lo
lleva a otro nivel. La home, la demo de Lumen y `/tour-360/` quedan fuera salvo la ola 6 (opcional).

Un PR por lote, en serie (casi todos tocan `messages/*.json` y `components/portal/portal.css`).

---

## 1. Norte: «Lumen, una ciudad que se recorre»

Hoy el portal es una buena página de avisos. El salto premium es que **el portal entero sea un lugar**: Lumen, la ciudad ficticia,
como una maqueta viva. Se entra desde arriba, se baja a un barrio, se abre una casa, el plano se levanta en paredes y se camina
adentro. Todo lo demás (tarjetas, buscador, subastas) son puertas a ese mundo. Lo que nadie más tiene, el 3D propio, deja de
estar escondido detrás de un botón y pasa a ser la portada.

Tres ideas guían cada decisión:

1. **Maqueta de arquitecto, no videojuego.** Luz cálida, verdes apagados, sombras suaves, papel y madera. Movimiento lento y
   preciso, como una cámara sobre una maqueta.
2. **Cada número cuenta algo.** Superficies, precios, relojes y progreso se animan porque informan, no para decorar.
3. **Nada hace esperar de más.** Solo hay cargas donde hay una espera real; lo demás entra animado sin bloquear.

---

## 2. Crítica UX/UI (estado del 06/12/2026)

Severidad: **Alta** = frena la sensación premium o la conversión; **Media** = se nota; **Baja** = detalle.

### En todo el portal

| # | Sev. | Qué pasa | Por qué importa |
|---|---|---|---|
| G1 | Alta | **Las imágenes son el punto débil.** Los renders tienen verde lima saturado, luz plana y árboles de videojuego. Chocan con el marfil y el bosque y se leen como render, no como foto de estudio. | Es lo primero que se ve en cada tarjeta. La paleta es premium y las fotos no. |
| G2 | Alta | **Cero movimiento.** El portal no usa el motor que ya existe en el repo (`components/motion`: `Reveal`, `DrawLine`, `CountUp`, `Occult`). Todo aparece quieto, sin jerarquía en el tiempo ni transiciones entre páginas. | Sin ritmo, la página se siente plantilla aunque el diseño esté cuidado. |
| G3 | Alta | **Componentes genéricos:** selects nativos, íconos de `lucide-react`, chips y tarjetas que podrían ser de cualquier portal. | Lo premium está en el detalle propio. |
| G4 | Media | **El 3D aparece tarde.** En la portada es solo una foto; en el aviso hay que bajar, tocar «Entrar a la casa» y esperar con un «Cargando…» de texto. | Es el diferencial y está escondido. |
| G5 | Media | **Las fotos aparecen de golpe:** no hay placeholder borroso ni `srcset`, y la portada es una sola imagen de 2400 px. | Salto visual en conexiones lentas; peso de más en celular. |
| G6 | Media | **Diseñado para muchos avisos y hay cuatro.** La grilla y el mapa piden 40 y se sienten vacíos. | Con 4, cada uno debería ser un destacado, no una fila más. |
| G7 | Baja | El anillo de foco del portal es verde; la regla general de roofy dice ámbar. | Coherencia con la regla (ver decisión 2). |
| G8 | Baja | Micro-tipografía: rótulos en mayúsculas con espaciado genérico; precios sin estilo propio. | Detalle que separa «correcto» de «cuidado». |

### Portada

| # | Sev. | Qué pasa |
|---|---|---|
| H1 | Alta | El hero es una foto quieta; el título tapa la casa; el buscador encima es correcto pero de plantilla. |
| H2 | Media | «Todos los avisos incluyen» (360°, maqueta, plano, recorrido) es el diferencial y está dicho en una fila de chips chicos. |
| H3 | Media | Tarjetas: el interruptor Foto/Plano tapa la foto y compite con las etiquetas; no hay carrusel, ni «guardar», ni vista previa del 3D. |
| H4 | Media | El mapa es plano y sin relieve; la sincronía tarjeta ↔ pin existe, pero no se anima. |
| H5 | Media | El buscador que conversa arranca con un gran blanco vacío, parece un chat genérico, no muestra en qué paso va y el resultado es una lista, no un momento. |
| H6 | Media | La banda de subastas no se siente en vivo: un punto que parpadea, sin reloj ni actividad. |
| H7 | Alta | «Así se ve cada aviso» cuenta la mejor historia del producto (plano → 3D → caminar) con una imagen fija y una lista. Es el lugar natural del scroll world. |
| H8 | Baja | La tarjeta «Para inmobiliarias» es correcta pero fría: tres botones apilados, sin prueba visual. |

### Aviso

| # | Sev. | Qué pasa |
|---|---|---|
| A1 | Media | La galería no se abre: sin pantalla completa, ni contador, ni deslizar con el dedo en grande. |
| A2 | Alta | El visor arranca con un póster y un botón; la carga no muestra progreso; las pestañas y botones son los de Eclipse sobre el bloque verde. |
| A3 | Media | El plano y la tabla de ambientes no se hablan: tocar «Cocina» no la marca en el plano. |
| A4 | Media | En celular, precio y acción no quedan a mano al bajar: falta una barra inferior fija (precio + «Recorrer en 3D» u «Ofertar»). |
| A5 | Baja | La ubicación es un mapa con un pin y nada más (sin referencias ni distancias ilustrativas). |
| A6 | Baja | Ficha y características con íconos finos y genéricos; la descripción no se puede plegar. |

### Subastas

| # | Sev. | Qué pasa |
|---|---|---|
| S1 | Media | La página explica con tres pasos estáticos; las filas de lotes no tienen reloj ni estado vivo. |
| S2 | Media | La sala funciona, pero es austera: las ofertas de otros no se sienten llegar, no hay ranking de paletas y el final no tiene un momento. |

---

## 3. Reglas y límites (no se negocian)

- **Honestidad:** «Demo» en todo lo ficticio; la subasta dice «simulación»; ninguna gamificación inventa urgencia, escasez ni
  premios. Nada se envía; lo que se guarde queda solo en el dispositivo y se puede borrar.
- **Movimiento:** en el DOM solo `transform`, `opacity` y `clip-path` (los trazos se dibujan con `clip-path` o como las láminas,
  nunca animando `stroke-dashoffset` ni medidas). Con `prefers-reduced-motion`: todo quieto, sin cargas animadas, sin pin, y el
  scroll world pasa a una secuencia de imágenes.
- **Cargas:** solo donde hay espera real (visor 3D, mundo 3D, primera visita con fuentes y portada), con tope de 1,2 s en la
  primera visita; nunca en la navegación interna. El resto son entradas de 400–700 ms que no bloquean ni el scroll ni los clics.
- **Pin y scroll:** el scroll se ata a la cámara solo con mouse o trackpad en pantallas anchas; en táctil, nunca (la misma
  regla que el hero de la home): ahí se avanza por pasos con botones.
- **Un solo acento sólido por pantalla** (bosque en el portal). Táctiles ≥ 44 px, sin scroll horizontal a 360 px, teclado
  completo y contraste AA.
- **Sin dependencias nuevas:** GSAP (con ScrollTrigger, que viene en el mismo paquete) y el motor WebGL2 propio alcanzan;
  nada de Three.js, Lottie ni librerías de UI.
- **Presupuesto:** LCP < 2,5 s en un celular medio; ≤ 170 KB de JS propio por página antes de abrir el 3D; 60 fps en escritorio y
  30 en celular en el mundo 3D, que se pausa fuera de pantalla; CLS < 0,05.
- Next 16 cambia APIs: antes de tocar transiciones o rutas se lee su guía en `node_modules/next/dist/docs/` (`AGENTS.md`).

---

## 4. Las cuatro grandes piezas

### 4.1 Motion graphics

Un sistema, no efectos sueltos: duraciones (120 / 240 / 480 / 900 ms), tres curvas (`--ease-expo` para entrar, una suave para
salir y una «de maqueta» lenta para la cámara) y un escalonado de 40–60 ms. Se aplica en:

- **Entradas:** títulos que se revelan por líneas (`Occult`), tarjetas que llegan escalonadas, la portada que se aclara.
- **Datos:** precios y superficies que corren (`CountUp`), barras de superficie por ambiente, el reloj de la subasta como anillo
  (una máscara que gira con `transform`).
- **Dibujo:** el plano que se traza al entrar (`DrawLine` con `clip-path`), el mapa que se arma por capas.
- **Continuidad:** la foto de la tarjeta viaja hasta el aviso (transición de vistas), el pin y la tarjeta se responden.

### 4.2 Cargas animadas por sección

Una carga que hace esperar empeora la experiencia, así que se separan dos cosas:

| Tipo | Dónde | Qué se ve |
|---|---|---|
| **Carga real** | Primera visita (fuentes + portada) | El logo: el eclipse cubre el techo de la casa y se abre la portada. Tope de 1,2 s; no vuelve en la navegación interna. |
| **Carga real** | Visor 3D del aviso | El progreso verdadero dibujado como obra: plano → paredes → muebles → luz, cada etapa cuando el motor la termina. |
| **Carga real** | Mundo 3D (ola 3) | La ciudad se arma desde el plano urbano mientras baja la escena. |
| **Entrada** (no bloquea) | Resultados | Las tarjetas salen del mapa y se acomodan. |
| **Entrada** | Buscador | El buscador «se conecta»: estado, avatar y la primera pregunta con su ritmo. |
| **Entrada** | Subastas | El reloj arranca y llega la última oferta. |
| **Entrada** | Inmobiliarias | Un sello que se estampa. |

### 4.3 Gamificación (honesta)

Juegos que ayudan a decidir, nunca presión para comprar:

- **Recorrido completo:** en el visor, un anillo de progreso de ambientes visitados y de detalles «i» encontrados («Encontraste
  4 de 6 detalles»), con un sello al completar.
- **Tu casa en 4 preguntas:** el buscador que conversa como juego corto, con barra de progreso, **% de coincidencia** por casa
  (sale de `fits`, es real) y el resultado revelado como carta que se da vuelta. «Tu búsqueda» se comparte como un enlace con los
  filtros en el hash: nada se envía.
- **Mi lista y comparador:** guardar avisos (solo en el dispositivo, con «Borrar mi lista»), comparar dos o tres lado a lado
  (ficha, plano, superficie por ambiente).
- **Subasta 2.0:** paleta propia con número, ranking de paletas en vivo, ofertas que llegan animadas, final con martillo y sello,
  sonido opcional (apagado por defecto). Siempre con el sello «simulación».
- **Barrios por descubrir:** el mapa revela la ficha de cada barrio al recorrerlo.

### 4.4 Scroll world

Escritorio con mouse o trackpad: la portada es Lumen en 3D (maqueta isométrica con el motor propio: barrios, río, parque y las
cuatro casas en su lugar). El scroll mueve la cámara:

1. Vista aérea de la ciudad con el buscador.
2. Baja a cada barrio; su aviso aparece como etiqueta en la maqueta.
3. Elige una casa: el plano 2D se extruye en paredes, aparecen los muebles y se cierra el techo (reemplaza «Así se ve cada aviso»).
4. La cámara entra y camina a 1,5 m; al final, «Ver el aviso».

En celular y táctil, la misma historia en cuatro pasos con botones y vistas pre-renderizadas; con movimiento reducido, cuatro
imágenes fijas con su texto. Sin WebGL2, las imágenes. El mapa de resultados conversa con el mundo: tocar un pin vuela a esa casa.

---

## 5. Revisión componente por componente

| Componente | Hoy | Versión propia y premium | Lote |
|---|---|---|---|
| Fotos de los avisos | Render lima, luz plana, sin placeholder | Etalonado de maqueta (luz cálida, verdes apagados, sombra de contacto), placeholder borroso embebido, `srcset` 640/1280/2400 | P0.3 |
| Íconos | `lucide-react` | Set propio (~30) en trazo de 1,5 px con puntas suaves, dibujados para el portal (casa, plano, eclipse, paleta, martillo) | P1.1 |
| Logo `Mark` | Estático | Animado en la primera carga: el eclipse cubre el techo | P2.1 |
| Encabezado | Fijo, igual al bajar | Se compacta al bajar, buscador mini, contador de «Mi lista» | P1.6 |
| Botones | Pastilla con hover de color | Estados completos: presión, carga con progreso y éxito, brillo al pasar (`LightSweep`) solo en el acento | P1.2 |
| Pestañas Comprar/Alquilar/Subastas | Fondo que cambia | Indicador que se desliza con `transform`; teclado con flechas | P1.2 |
| Selects | Nativos | Listbox propia accesible (teclado, búsqueda por letra); en celular, hoja inferior | P1.2 |
| Chips de filtros activos | Pastillas planas | Entran y salen animados; «Limpiar» con deshacer | P1.2 |
| «Todos los avisos incluyen» | Fila de chips | Cuatro mini láminas animadas (360°, maqueta, plano, recorrido) | P2.2 |
| Tarjeta de aviso | Foto + interruptor Foto/Plano | Carrusel con arrastre, vista previa de la maqueta girando (sprite de 12 cuadros, sin WebGL por tarjeta), precio que corre, «Guardar», % de coincidencia | P1.3 |
| Lista / Mapa | Segmentado simple | Transición compartida entre lista y mapa en celular | P1.3 |
| Mapa ilustrado | SVG plano | Capas con relieve suave, pins con precio que se agrandan al pasar, barrios que se revelan, puente al mundo 3D | P3.5 / P4.5 |
| Buscador que conversa | Chat genérico, blanco inicial | Juego de 4 preguntas con progreso, cartas de resultado con %, estado inicial con ejemplos ilustrados | P4.2 |
| Banda de subastas | Tarjetas quietas | Reloj en anillo, última oferta que entra, «en vivo» real | P2.5 |
| «Así se ve cada aviso» | Imagen + lista | Escena «del plano a la casa» atada al scroll | P3.3 |
| Tarjeta «Para inmobiliarias» | Tres botones | Prueba visual (antes/después de un aviso), un acento y dos enlaces | P1.6 |
| Pie | Columnas | Mini mapa de Lumen y sello de demo | P1.6 |
| Migas | Texto | Con la miniatura del aviso al bajar | P1.6 |
| Galería | Mosaico sin abrir | Pantalla completa con teclado, deslizar, contador y «Ver en 3D desde acá» | P1.4 |
| Bloque de título y ficha | Grilla limpia | Íconos propios, números que corren al entrar, «leer más» | P1.5 |
| Plano + tabla | Separados | Se hablan: fila ↔ ambiente iluminado; el plano se dibuja al entrar; barras de superficie | P1.5 |
| Visor 3D (UI) | Pestañas y botones de Eclipse | Pestañas y controles del portal, cargador por etapas, anillo de progreso del recorrido | P2.3 / P4.1 |
| Barra fija en celular | No existe | Precio + acción principal, aparece al pasar el título | P1.5 |
| Ubicación | Un pin | Referencias ilustrativas (río, parque, avenida) y el barrio | P1.5 |
| Sala de subasta | Funcional y austera | Paleta propia, ranking, ofertas animadas, final con martillo y sello, sonido opcional | P4.4 |
| Página de subastas | Pasos quietos | Reloj vivo por lote y los pasos como una secuencia animada | P2.5 / P4.4 |
| Vacíos, errores, esqueletos | Texto | Ilustrados, con la acción; esqueletos de tarjeta | P1.7 |
| Avisos del kit | Del kit de demos | Con la piel del portal y «Deshacer» (guardar y quitar) | P1.7 |
| Transiciones de página | No hay | Foto de la tarjeta → aviso, encabezado estable | P2.4 |

---

## 6. Olas y lotes

**Modelo:** Opus 5.5 para criterio visual, WebGL, coreografía y accesibilidad compleja; Sonnet 5.5 para componentes, CSS y textos
con el diseño ya decidido; Haiku 5.5 para docs, capturas y chequeos mecánicos.
**Esfuerzo:** nivel de razonamiento de la sesión (`low` · `medium` · `high` · `xhigh`; `max` no se usa salvo pedido).
**Tamaño:** S = una sesión · M = una o dos · L = tres o cuatro.

### Ola 0 — Fundaciones (lo que todo lo demás necesita)

| Lote | Qué | Modelo | Esfuerzo | Tamaño | Depende de |
|---|---|---|---|---|---|
| P0.1 | Dirección de arte escrita (`docs/portal-arte.md`): referencias, tokens de movimiento (duraciones, curvas, escalonado), sombras, radios, capas, micro-tipografía; storyboard de la portada | Opus 5.5 | high | S | — |
| P0.2 | Motor de movimiento en el portal: `Reveal`, `Occult`, `DrawLine`, `CountUp` con los tokens; un hook de entrada por sección (observador, ocio, movimiento reducido); medición de rendimiento con Playwright | Sonnet 5.5 | medium | M | P0.1 |
| P0.3 | Etalonado del motor 3D (opcional por casa/página): luz cálida, verdes apagados, sombra de contacto, cielo de la paleta; volver a renderizar todas las fotos; placeholders borrosos y `srcset` | Opus 5.5 | xhigh | L | P0.1 |

### Ola 1 — Componentes propios

| Lote | Qué | Modelo | Esfuerzo | Tamaño | Depende de |
|---|---|---|---|---|---|
| P1.1 | Set de íconos propio (~30) y reemplazo de `lucide-react` en el portal | Opus 5.5 | high | M | P0.1 |
| P1.2 | Controles: botones con estados, pestañas con indicador, listbox propia (hoja inferior en celular), chips animados | Opus 5.5 | high | L | P1.1 |
| P1.3 | Tarjeta 2.0: carrusel, vista previa de maqueta (sprite), «Guardar», precio que corre; Lista ↔ Mapa animado | Opus 5.5 | high | M | P0.3, P1.2 |
| P1.4 | Galería a pantalla completa con teclado y deslizar | Sonnet 5.5 | high | M | P1.1 |
| P1.5 | Aviso: plano ↔ tabla conectados, plano que se dibuja, ficha con números, barra fija en celular, ubicación con referencias | Sonnet 5.5 | high | M | P0.2, P1.1 |
| P1.6 | Encabezado que se compacta, migas, pie con mini mapa, tarjeta «Para inmobiliarias» | Sonnet 5.5 | medium | S | P1.2 |
| P1.7 | Estados: vacíos ilustrados, errores, esqueletos, avisos del kit con la piel del portal | Sonnet 5.5 | medium | S | P1.1 |

### Ola 2 — Cargas y motion graphics

| Lote | Qué | Modelo | Esfuerzo | Tamaño | Depende de |
|---|---|---|---|---|---|
| P2.1 | Carga de primera visita con el logo animado (tope 1,2 s, nunca en navegación interna) | Opus 5.5 | high | S | P0.2 |
| P2.2 | Entradas por sección (resultados desde el mapa, buscador que se conecta, inmobiliarias con sello, mini láminas de «incluye») | Opus 5.5 | high | M | P0.2, P1.3 |
| P2.3 | Cargador real del visor 3D por etapas y UI del visor con la piel del portal | Opus 5.5 | xhigh | M | P0.3 |
| P2.4 | Transiciones de página (foto de la tarjeta → aviso), leyendo antes la guía de Next 16 | Opus 5.5 | high | M | P1.3 |
| P2.5 | Datos en movimiento: precios y superficies, reloj de subasta en anillo, banda de subastas viva, lotes con reloj | Sonnet 5.5 | medium | S | P0.2 |

### Ola 3 — Scroll world «Lumen»

| Lote | Qué | Modelo | Esfuerzo | Tamaño | Depende de |
|---|---|---|---|---|---|
| P3.1 | Storyboard del mundo (escritorio, celular por pasos, movimiento reducido), cámara y textos de cada parada | Opus 5.5 | xhigh | S | P0.1 |
| P3.2 | La ciudad en 3D con el motor propio: barrios, río, parque, avenidas y las cuatro casas; cámara atada al scroll (solo con mouse) | Opus 5.5 | xhigh | L | P0.3, P3.1 |
| P3.3 | «Del plano a la casa»: extrusión de paredes, muebles, techo y caminata a 1,5 m, atada al scroll | Opus 5.5 | xhigh | L | P3.2 |
| P3.4 | Respaldo y rendimiento: secuencia pre-renderizada para celular y sin WebGL2, pausa fuera de pantalla, tope de densidad de píxeles, medición de fps | Sonnet 5.5 | high | M | P3.3 |
| P3.5 | El mapa de resultados conversa con el mundo (tocar un pin vuela a la casa) | Opus 5.5 | high | M | P3.2 |

### Ola 4 — Gamificación

| Lote | Qué | Modelo | Esfuerzo | Tamaño | Depende de |
|---|---|---|---|---|---|
| P4.1 | Recorrido completo: anillo de ambientes y detalles encontrados, sello al completar | Sonnet 5.5 | high | M | P2.3 |
| P4.2 | Tu casa en 4 preguntas: progreso, % de coincidencia, cartas que se dan vuelta, enlace para compartir la búsqueda | Opus 5.5 | high | M | P1.3 |
| P4.3 | Mi lista y comparador (solo en el dispositivo, con «Borrar») | Sonnet 5.5 | high | M | P1.3 |
| P4.4 | Subasta 2.0: paleta propia, ranking, ofertas animadas, final con martillo y sello, sonido opcional | Opus 5.5 | high | M | P2.5 |
| P4.5 | Barrios por descubrir en el mapa | Sonnet 5.5 | medium | S | P3.5 |

### Ola 5 — Pulido y QA

| Lote | Qué | Modelo | Esfuerzo | Tamaño | Depende de |
|---|---|---|---|---|---|
| P5.1 | Repaso de textos nuevos en es/en/pt (tono, largo en celular) | Sonnet 5.5 | medium | S | olas 1–4 |
| P5.2 | Accesibilidad: teclado, lector de pantalla (`aria-live` en juegos y subasta), contraste, foco, movimiento reducido pieza por pieza | Opus 5.5 | high | M | olas 1–4 |
| P5.3 | Rendimiento y hojas de capturas (360, 412, 1440 px; reducido; en/pt) | Haiku 5.5 | medium | S | P5.2 |
| P5.4 | Docs (`docs/portal.md`, `CLAUDE.md`, decisiones), smoke de Hostinger, estado de este plan | Haiku 5.5 | low | S | P5.3 |

### Ola 6 — Opcional: el resto del sitio

| Lote | Qué | Modelo | Esfuerzo | Tamaño | Depende de |
|---|---|---|---|---|---|
| P6.1 | Llevar lo que sirva a la home, la demo y `/tour-360/` (solo con OK de Ignacio; hoy siguen con la estética de Eclipse) | Opus 5.5 | high | L | ola 5 |

**Orden recomendado:** ola 0 → 1 → 2 → 4 → 3 → 5. La gamificación (4) puede ir antes que el mundo 3D (3): es más barata, se ve
enseguida y no depende de él, salvo P4.5. **Total:** 29 lotes en las olas 0–5 (30 con la opcional), entre 37 y 56 sesiones según cuánto se itere en la ola 3.

---

## 7. Decisiones por defecto (vigentes mientras Ignacio no diga otra cosa)

| # | Decisión | Por defecto |
|---|---|---|
| 1 | ¿El etalonado del motor (P0.3) llega también al tour 360? | No: va como opción del motor y el tour 360 queda como está (Ignacio dijo que está «de 10») |
| 2 | Anillo de foco en el portal | Verde bosque: el portal no tiene ámbar. Se anota como excepción a la regla general |
| 3 | Guardar en el dispositivo («Mi lista», progreso del recorrido) | Sí, en `localStorage`, con «Borrar», sin cuentas ni envío |
| 4 | Sonido en la subasta | Apagado por defecto, con un botón para activarlo |
| 5 | Scroll world en celular | Por pasos con botones, sin atar el scroll |
| 6 | ¿Más casas? (con 4 el portal se siente vacío) | Diseñar para 4 destacados; dos casas nuevas serían un lote aparte (Opus 5.5 · high · L) |
| 7 | Ola 6 (resto del sitio) | No, hasta que Ignacio lo pida |

---

## 8. Cómo se prueba cada lote

- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` en `/` y en `/roofy`.
- Navegador (Playwright preinstalado): escritorio 1440, Pixel 7 y 360 px; movimiento reducido; en y pt; sin errores de
  consola, sin scroll horizontal, táctiles ≥ 44 px.
- Rendimiento: LCP, CLS, peso de JS por página; fps en el mundo 3D.
- Capturas antes/después en hoja de contacto, revisadas con ojo crítico antes del PR.

## Estado

| Lote | Estado |
|---|---|
| P0.1 – P6.1 | Pendientes de aprobación |
