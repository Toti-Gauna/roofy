# Tour 360 de una casa (`/<idioma>/tour-360/`)

Página para venderle tours 360 a las inmobiliarias: se recorre **Casa Aurora**, una casa ficticia (etiqueta «Demo» siempre a la
vista), y abajo se explica qué ve el interesado y cómo pedirlo (WhatsApp, sin precio: no hay uno publicado). Desde la home se llega
por el enlace del pie («Ver el tour 360 de una casa»).

## Cómo está hecho

- **Sin fotos ni modelos:** la casa se construye por código (cajas, cilindros y esferas) y se dibuja con **WebGL2 puro**, sin
  dependencias nuevas. Sol desde el norte (la casa está en Argentina) con un mapa de sombras que se calcula una sola vez, oclusión
  suave en los rincones, pisos, azulejos, pasto y agua procedurales, cielo con nubes y tono fílmico.
- `lib/tour360/house.ts` — los datos que comparten la escena 3D y el plano: ambientes, paredes, aberturas, pileta, puntos de vista,
  puertas (`LINKS`), recorrido entre ambientes (`route`) y puntos de detalle. Ningún texto: todo sale de `messages/*.json`
  (`tour360.*`, `tour360Meta.*`).
- `components/tour360/scene.ts` — la casa en triángulos (paredes cortadas por sus aberturas, muebles, jardín, pileta).
- `components/tour360/engine.ts` — el renderizador. Se carga solo al tocar «Entrar a la casa» (`import()`), así la página pesa poco.
- `components/tour360/Tour360.tsx` — el visor: arrastrar (o flechas) para mirar, pellizcar o Ctrl+rueda para acercar (la rueda sola
  acerca solo en pantalla completa, para no robarle el scroll a la página), círculos en las puertas que **caminan** al otro
  ambiente pasando por las puertas, puntos «i» con detalles, plano con la posición y hacia dónde se mira, lista de ambientes
  (el camino del teclado), «Girar sola» (apagado al empezar), pantalla completa.
- `components/tour360/FloorPlan.tsx` — el plano en SVG, dibujado con los mismos datos.
- Portada: `public/tour-360/poster.webp`, renderizada con el mismo motor: `node scripts/tour360-poster.mjs`. **Si cambia la casa
  o el motor, se vuelve a correr.**

## Reglas que cumple

- Honestidad: «Demo» en la portada, en el visor y en la ficha; la nota dice que la casa es ficticia y recreada en 3D, y que en una
  propiedad real el tour se arma con fotos 360. Ningún precio (`tests/tour360.test.ts` lo exige en los tres idiomas).
- Nada arranca solo; movimiento reducido: sin caminata (corte), sin inercia, sin «Girar sola», agua quieta.
- Accesibilidad: el escenario es enfocable (flechas, + y −, Escape), cada punto es un botón con nombre y, si recibe el foco fuera de
  cuadro, la vista gira hacia él; el plano es decorativo porque la lista de ambientes hace lo mismo; avisos con `aria-live`.
- Mobile-first: sin scroll horizontal a 360 px, botones de 44 px (el aro de la puerta se achica con la distancia, el botón no).
- `noindex` como el resto del sitio de prueba. Sin WebGL2, la portada lo dice y muestra el plano.

## Pendiente de Ignacio

Ver `docs/decisiones-abiertas.md` → «Tour 360».
