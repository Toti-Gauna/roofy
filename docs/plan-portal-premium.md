# Portal premium: crítica UX/UI y plan por olas (fase P)

Plan P0, para aprobar por Ignacio (06/12/2026). Pedido: que el portal de propiedades (`/<idioma>/propiedades/`, sus avisos y
subastas) sea estéticamente más premium y distinto, con motion graphics, cargas animadas por sección, gamificación, un
«scroll world» y un video narrado de cada inmueble, revisando y haciendo propio cada componente. Parte del rediseño «Marfil y bosque» (PR #11) y no lo tira: lo
lleva a otro nivel. La home, la demo de Lumen y `/tour-360/` quedan fuera salvo la ola opcional.

Tres olas, una por modelo, cada una hecha de corrido por ese modelo y su esfuerzo (§6). En serie: casi todo toca
`messages/*.json` y `components/portal/portal.css`.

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
- **Video:** nada se filma (método Kinetic Studio, `docs/video-factory.md`): la película sale del motor 3D propio y de una
  línea de tiempo en pausa. Sello «Demo · datos ficticios» en cada cuadro, nunca arranca solo, empieza sin sonido, subtítulos y
  transcripción en los tres idiomas, y la voz figura en los créditos como lo que es (grabada o sintética). Se toma el formato
  del recorrido inmobiliario narrado, nunca el nombre, la marca ni la gráfica de un programa o canal existente.
- **Sin dependencias nuevas:** GSAP (con ScrollTrigger, que viene en el mismo paquete) y el motor WebGL2 propio alcanzan;
  nada de Three.js, Lottie ni librerías de UI.
- **Presupuesto:** LCP < 2,5 s en un celular medio; ≤ 170 KB de JS propio por página antes de abrir el 3D; 60 fps en escritorio y
  30 en celular en el mundo 3D, que se pausa fuera de pantalla; CLS < 0,05.
- Next 16 cambia APIs: antes de tocar transiciones o rutas se lee su guía en `node_modules/next/dist/docs/` (`AGENTS.md`).

---

## 4. Las cinco grandes piezas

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
| **Carga real** | Mundo 3D (scroll world) | La ciudad se arma desde el plano urbano mientras baja la escena. |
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

### 4.5 Video narrado del inmueble

Un video de cada propiedad en formato de recorrido inmobiliario narrado (la referencia que pidió Ignacio es el estilo
«panorama inmobiliario»): una voz que presenta la casa mientras la cámara la recorre, con la edición de un programa de
propiedades.

- **Guion (≈ 60–75 s):** apertura aérea del barrio y la fachada → llegada y entrada → recorrido ambiente por ambiente, con
  rótulos (ambiente, metros, un detalle) → la maqueta sin techo que gira → el plano que se dibuja con las medidas → exterior al
  atardecer → cierre con precio, barrio y «Recorrela en 3D». Cada frase de la voz cae en su corte.
- **Imagen:** cámaras del motor propio con movimientos de grúa, dron y steadicam (curvas suaves, sin saltos), con el etalonado de
  P0.3. Cortes a tiempo de música, rótulos en la estética del portal y el sello «Demo · datos ficticios».
- **Sonido:** la música es de la orquesta propia (`components/video/score/`, con melodía, armonía y bajo); la voz por encima, con
  la música bajando cuando habla; mezcla a −16 LUFS como el video de Contact.
- **Voz en los tres idiomas, con ElevenLabs** (decisión 9): guion por idioma en `messages/*.json`; el script de render pide
  cada frase a la API de ElevenLabs con `fetch` (sin SDK: ninguna dependencia nueva), modelo multilingüe, una voz por idioma
  (rioplatense en español, brasileña en portugués). Cada frase se guarda en el repo con el hash de su texto y su voz
  (`components/video/films/inmueble/voz/<idioma>/<hash>.mp3`): solo se vuelve a pedir lo que cambió, y el video se puede
  renderizar sin la clave. La duración real de cada frase ajusta los cortes. En los créditos: «Voz sintética (ElevenLabs)».
- **Formatos:** 16:9 para el aviso y 9:16 para redes; póster, subtítulos y transcripción. En el aviso, «Ver el video» al lado
  de la galería con el reproductor que ya existe (sin autoplay, sin sonido al empezar, un medio a la vez).
- **Una plantilla, no un video a mano:** la película toma cualquier casa de `lib/homes/houses/` (sus puntos de vista, su
  recorrido sugerido y su aviso), así cada casa nueva tiene su video con solo volver a renderizar.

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
| Video del inmueble | No existe | Recorrido narrado con voz, música propia, rótulos y plano; 16:9 y 9:16; «Ver el video» en el aviso | P3.6 |

---

## 6. Olas: una por modelo

Cada ola la hace **un solo modelo con un solo nivel de esfuerzo, todo junto**, en el orden de su tabla: una sesión larga que
sigue cuando el contexto se compacta. Un commit por lote; un PR (y publicación en Pages) al cerrar cada **tramo**, para poder
mirar el avance sin esperar la ola entera. Los números de lote (P0.1…) son los de la crítica y la tabla de componentes.

Para que cada ola no dependa de una posterior, algunos lotes cambiaron de modelo respecto del primer borrador: el motor de
movimiento (P0.2), los datos en movimiento (P2.5) y los respaldos del mundo 3D (P3.4) pasan a Opus; las transiciones de página
(P2.4) y la auditoría de accesibilidad (P5.2) pasan a Sonnet.

**Tamaño:** S = una sesión · M = una o dos · L = tres o cuatro.

### Ola 1 — Opus 5.5 · esfuerzo `xhigh`: el criterio, el 3D y lo que define el carácter

Todo lo que necesita ojo de diseño, el motor WebGL o coreografía. Va primero porque el resto se apoya en esto.

| Tramo | Lote | Qué | Tamaño |
|---|---|---|---|
| A. Fundaciones | P0.1 | Dirección de arte escrita (`docs/portal-arte.md`): referencias, tokens de movimiento, sombras, radios, capas, micro-tipografía; storyboard de la portada | S |
| | P0.2 | Motor de movimiento en el portal (`Reveal`, `Occult`, `DrawLine`, `CountUp` con los tokens), hook de entrada por sección, medición de rendimiento | M |
| | P0.3 | Etalonado del motor 3D (luz cálida, verdes apagados, sombra de contacto, cielo de la paleta), fotos nuevas, placeholders borrosos y `srcset` | L |
| B. Componentes | P1.1 | Set de íconos propio (~30) en lugar de `lucide-react` en el portal | M |
| | P1.2 | Controles: botones con estados, pestañas con indicador, listbox propia (hoja inferior en celular), chips animados | L |
| | P1.3 | Tarjeta 2.0: carrusel, vista previa de maqueta (sprite), «Guardar», precio que corre; Lista ↔ Mapa animado | M |
| C. Cargas y movimiento | P2.1 | Carga de primera visita con el logo animado (tope 1,2 s) | S |
| | P2.2 | Entradas por sección (resultados desde el mapa, buscador que se conecta, sello, mini láminas de «incluye») | M |
| | P2.3 | Cargador real del visor 3D por etapas y UI del visor con la piel del portal | M |
| | P2.5 | Datos en movimiento: precios, superficies, reloj de subasta en anillo, banda y lotes vivos | S |
| D. Scroll world | P3.1 | Storyboard del mundo (escritorio, celular por pasos, movimiento reducido) | S |
| | P3.2 | Lumen en 3D con el motor propio y la cámara atada al scroll (solo con mouse) | L |
| | P3.3 | «Del plano a la casa»: paredes, muebles, techo y caminata a 1,5 m | L |
| | P3.4 | Respaldos y rendimiento: pasos pre-renderizados en celular y sin WebGL2, pausa fuera de pantalla, fps | M |
| | P3.5 | El mapa de resultados conversa con el mundo | M |
| E. Juegos con carácter | P4.2 | Tu casa en 4 preguntas: progreso, % de coincidencia, cartas que se dan vuelta, búsqueda para compartir | M |
| | P4.4 | Subasta 2.0: paleta propia, ranking, ofertas animadas, final con martillo y sello, sonido opcional | M |
| F. Video | P3.6 | **Video narrado del inmueble** (§4.5): storyboard, guion y locución en es/en/pt, película como plantilla para cualquier casa, música de la orquesta, mezcla, 16:9 y 9:16, subtítulos, transcripción, registro con `sourceHash` y «Ver el video» en el aviso. Primero Casa Aurora; las demás al aprobarla (decisión 10) | L |

18 lotes · entre 28 y 41 sesiones. Cada tramo cierra con su PR y su publicación.

### Ola 2 — Sonnet 5.5 · esfuerzo `high`: completar sobre lo ya decidido

Con la dirección de arte, los tokens, los íconos y los controles hechos, el resto es aplicar con cuidado.

| Tramo | Lote | Qué | Tamaño |
|---|---|---|---|
| A. Aviso y piezas | P1.4 | Galería a pantalla completa con teclado y deslizar | M |
| | P1.5 | Plano ↔ tabla conectados, plano que se dibuja, ficha con números, barra fija en celular, ubicación con referencias | M |
| | P1.6 | Encabezado que se compacta, migas, pie con mini mapa, tarjeta «Para inmobiliarias» | S |
| | P1.7 | Vacíos ilustrados, errores, esqueletos, avisos del kit con la piel del portal | S |
| | P2.4 | Transiciones de página (foto de la tarjeta → aviso), leyendo antes la guía de Next 16 | M |
| B. Juegos | P4.1 | Recorrido completo: anillo de ambientes y detalles encontrados, sello | M |
| | P4.3 | Mi lista y comparador (solo en el dispositivo, con «Borrar») | M |
| | P4.5 | Barrios por descubrir en el mapa | S |
| C. Repaso | P5.1 | Textos nuevos en es/en/pt (tono, largo en celular) | S |
| | P5.2 | Accesibilidad de todo el portal: teclado, lector de pantalla, contraste, foco, movimiento reducido pieza por pieza | M |

10 lotes · entre 10 y 16 sesiones.

### Ola 3 — Haiku 5.5 · esfuerzo `medium`: medir y dejar todo escrito

| Tramo | Lote | Qué | Tamaño |
|---|---|---|---|
| Cierre | P5.3 | Rendimiento (LCP, CLS, peso por página, fps, peso de cada video) y hojas de capturas (360, 412, 1440 px; reducido; en/pt), con lo que falle anotado para corregir | S |
| | P5.4 | Docs (`docs/portal.md`, `CLAUDE.md`, decisiones), smoke de Hostinger, estado de este plan | S |

2 lotes · unas 2 sesiones. Si P5.3 encuentra algo que no es mecánico, no lo arregla: lo deja anotado y vuelve a la ola que
corresponde.

### Ola opcional — Opus 5.5 · `xhigh`: el resto del sitio

| Lote | Qué | Tamaño |
|---|---|---|
| P6.1 | Llevar lo que sirva a la home, la demo y `/tour-360/` (solo con OK de Ignacio; hoy siguen con la estética de Eclipse) | L |

**Total:** 30 lotes en tres olas (31 con la opcional), entre 40 y 59 sesiones.

**Por qué este orden:** Opus deja hecho todo lo que define cómo se ve y se mueve el portal; Sonnet lo completa con esas piezas
y repasa textos y accesibilidad (sin tocar los textos de los videos ya renderizados, que pedirían volver a renderizar); Haiku mide
y documenta. Ninguna ola espera a una posterior.

---

## 7. Decisiones por defecto (vigentes mientras Ignacio no diga otra cosa)

| # | Decisión | Por defecto |
|---|---|---|
| 1 | ¿El etalonado del motor (P0.3) llega también al tour 360? | No: va como opción del motor y el tour 360 queda como está (Ignacio dijo que está «de 10») |
| 2 | Anillo de foco en el portal | Verde bosque: el portal no tiene ámbar. Se anota como excepción a la regla general |
| 3 | Guardar en el dispositivo («Mi lista», progreso del recorrido) | Sí, en `localStorage`, con «Borrar», sin cuentas ni envío |
| 4 | Sonido en la subasta | Apagado por defecto, con un botón para activarlo |
| 5 | Scroll world en celular | Por pasos con botones, sin atar el scroll |
| 6 | ¿Más casas? (con 4 el portal se siente vacío) | Diseñar para 4 destacados; dos casas nuevas serían un lote aparte de la ola de Opus (L) |
| 7 | Ola opcional (resto del sitio) | No, hasta que Ignacio lo pida |
| 8 | Un PR por lote o por tramo | Por tramo (commit por lote): menos PR, y se ve el avance en Pages al cerrar cada tramo |
| 9 | De dónde sale la voz del video (P3.6) | **Decidido (Ignacio, 06/12/2026): ElevenLabs, con su cuenta.** La clave nunca va al repo: se carga como secreto de red del entorno de la sesión que haga el tramo F (host `api.elevenlabs.io`, encabezado `xi-api-key`), en un entorno propio de roofy y no en el Default. Las voces se eligen al empezar el tramo F con muestras de cada idioma; si se usa una voz clonada, solo la del propio Ignacio y con su consentimiento. Hay que confirmar que el plan de ElevenLabs permita uso comercial |
| 10 | Qué videos y formatos | Casa Aurora en es/en/pt, 16:9 y 9:16 (6 archivos); las otras tres casas al aprobar el primero. Todos los videos juntos pesarían unos 150 MB: si eso molesta en el repo, se sirven desde otro lado (decisión aparte) |

---

## 8. Cómo se prueba cada lote

- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` en `/` y en `/roofy`.
- Navegador (Playwright preinstalado): escritorio 1440, Pixel 7 y 360 px; movimiento reducido; en y pt; sin errores de
  consola, sin scroll horizontal, táctiles ≥ 44 px.
- Rendimiento: LCP, CLS, peso de JS por página; fps en el mundo 3D.
- Capturas antes/después en hoja de contacto, revisadas con ojo crítico antes del PR.

## Estado

| Ola | Estado |
|---|---|
| Ola 1 (Opus 5.5 · xhigh) | En curso: tramo A (P0.1–P0.3) hecho el 06/12/2026, tramo B (P1.1–P1.3) el 07/12/2026, tramo C (P2.1, P2.2, P2.3, P2.5) el 10/12/2026; siguen D–F |
| Ola 2 (Sonnet 5.5 · high) | Pendiente |
| Ola 3 (Haiku 5.5 · medium) | Pendiente |
| Ola opcional (P6.1) | Sin aprobar |
