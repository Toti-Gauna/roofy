# Tour 360 de una casa (`/<idioma>/tour-360/`)

Página para venderle tours 360 a las inmobiliarias: se recorre **Casa Aurora**, una casa ficticia (etiqueta «Demo» siempre a la
vista), y abajo se explica qué ve el interesado y cómo pedirlo (WhatsApp, sin precio: no hay uno publicado). Desde la home se llega
por el enlace del pie («Ver el tour 360 de una casa»).

## Cómo está hecho

- La casa y el visor son los mismos del portal de propiedades (`docs/portal.md`): Casa Aurora es `lib/homes/houses/aurora.ts` y
  la página usa `HomeViewer` (`components/homes/`) con un solo modo, el recorrido 360°. Los textos compartidos del visor salen de
  `homes.*`; el título, la nota de portada y los nombres de los ambientes, de `tour360.*`.
- **Sin fotos ni modelos:** la casa se construye por código y se dibuja con **WebGL2 puro**, sin dependencias nuevas. Sol desde el
  norte (la casa está en Argentina) con un mapa de sombras que se calcula una sola vez, oclusión suave en los rincones, pisos,
  azulejos, pasto y agua procedurales, cielo con nubes y tono fílmico. El renderizador se carga solo al tocar «Entrar a la casa».
- El visor: arrastrar (o flechas) para mirar, pellizcar o Ctrl+rueda para acercar (la rueda sola acerca solo en pantalla completa,
  para no robarle el scroll a la página), círculos en las puertas que **caminan** al otro ambiente pasando por las puertas, puntos
  «i» con detalles, plano con la posición y hacia dónde se mira, lista de ambientes (el camino del teclado), «Girar sola» (apagado
  al empezar), pantalla completa.
- Portada: `public/tour-360/poster.webp`, renderizada con el mismo motor: `node scripts/homes-stills.mjs aurora`. **Si cambia la
  casa o el motor, se vuelve a correr.**
- Pruebas: `tests/tour360.test.ts` (lo propio de esta página) y `tests/homes.test.ts` (lo que cumple toda casa).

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
