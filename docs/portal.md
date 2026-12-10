# Portal de propiedades en 3D (`/<idioma>/propiedades/`)

Demo de un portal de avisos inmobiliarios para mostrarle a una inmobiliaria lo que Eclipse puede armarle: cada aviso se **recorre**
en vez de solo mirarse. Todo es ficticio y lo dice («Demo» en la barra, en cada tarjeta, en el visor y en la sala de subasta): las
cuatro propiedades, la inmobiliaria que publica (**Lumen Propiedades**) y los postores. La única acción real es WhatsApp; no se
envía ningún dato (ni consultas ni ofertas).

Nombre a la vista: **«Eclipse» + «propiedades»** (provisorio, ver `docs/decisiones-abiertas.md`). Es un portal propio: no usa el
nombre, la marca ni el aspecto de ningún portal existente.

## Estética (rediseño del 06/12/2026)

Pedido de Ignacio: que deje de verse «modo demo» y parezca un portal de verdad, más premium. El portal tiene **su propia estética,
clara**, aparte del sitio oscuro de Eclipse (la home, la demo de Lumen y `/tour-360/` siguen con la de Eclipse):

- Paleta **«Marfil y bosque»**: fondo marfil `#F7F4EE`, tinta `#16181D`, **verde bosque `#1F4D3F` como el único acento sólido**
  de cada pantalla (reemplaza al ámbar en el portal), bronce `#B08A57` para detalles (íconos de la ficha, rótulos), terracota
  `#C2553D` solo para lo que está en vivo (subastas). Bandas oscuras en bosque profundo `#12302A`; pie en `#0C201C`.
- Títulos en Instrument Serif (cursiva en verde o arena para la palabra que importa), el resto en Geist.
- Todo en `components/portal/portal.css`, con clases `pp-*` dentro de `.pp` (que redefine `--fg`, `--accent`, `--focus`… en claro).
  La sala de subasta usa `auc-*`. El visor 3D no cambia: va sobre un bloque oscuro (`.pp-stage`) con sus botones en marfil.
- Portada: `public/propiedades/hero.webp` (Los Álamos desde el jardín, 2400 × 1200, con copias de 800 y 1400), sale de
  `node scripts/homes-stills.mjs hero`.
- Dirección de arte (tokens de movimiento, sombras, radios, capas, storyboard de la portada): `docs/portal-arte.md`. Las
  secciones entran una vez con `Enter` / `useSectionEntry` (`components/portal/Enter.tsx`) y `data-pp-item` (`rise`, `open`,
  `draw`, `drop`); la portada entra solo con CSS desde el primer cuadro y el título nunca se mueve.

## Íconos, controles y tarjeta (tramo B de la fase P)

- **Íconos propios** (`components/portal/glyphs.tsx`, `<I.search size={18} aria-hidden />`): 48 dibujados para el portal en la
  grilla de 24, trazo de 1,5 px. En el portal no se importa `lucide-react` (`tests/portal.test.ts` lo controla); el resto del
  sitio lo sigue usando.
- **Controles:** `Segmented` (Comprar / Alquilar / Subastas, Lista / Mapa: grupo de radios con flechas y un indicador que se
  desliza con `clip-path`), `Listbox` (reemplaza a los `<select>`: teclado como un select nativo, búsqueda por letra; en
  celular, hoja desde abajo). Los chips de filtros entran y salen animados; «Ver todas» ofrece «Deshacer» durante 6 s. Botones:
  presión, un brillo que pasa solo en el acento y el estado «hecho» (`data-state="done"`, la oferta de la subasta).
- **Tarjeta 2.0** (`ListingCard.tsx`): carrusel que se desliza o se arrastra con el mouse (hasta tres fotos, la maqueta que gira
  y el plano), «Guardar» y el precio que corre la primera vez (`Tally`, sin GSAP). Cada cuadro carga recién cuando el visitante
  se acerca (hover, toque o foco): la portada pesa lo mismo que antes. La maqueta que gira es una tira de 12 cuadros
  (`public/propiedades/<id>/spin.webp`, `node scripts/homes-stills.mjs spin`) que avanza con CSS solo mientras se ve; el PH se
  balancea ±28° en vez de dar la vuelta (los vecinos lo taparían).
- **Mi lista** (`myList.ts`): lo guardado queda solo en este navegador (`localStorage`, `pp:mi-lista`), nunca se envía, con
  «Ver solo mi lista», «Borrar mi lista» y «Deshacer».
- **Lista ↔ Mapa** en celular cambia con View Transitions donde el navegador las tiene (si no, al instante).

## Cargas, entradas y datos en vivo (tramo C de la fase P)

- **Carga de primera visita** (`Loader.tsx`): el logo se arma (techo desde la cumbrera, el sol y la luna que lo cubre) y se
  levanta un telón; la portada se abre debajo. Espera las fuentes y la foto principal, nunca más de 1,2 s ni menos que el
  dibujo del logo. Una vez por pestaña (`sessionStorage`, `pp:visto`); sin JavaScript o con movimiento reducido no aparece.
- **Entradas por sección:** los resultados llegan desde el lado del mapa (`data-pp-item="deal"`, en escritorio), el buscador
  «se conecta» la primera vez que se ve (estado, avatar y el saludo pensado y escrito), el sello de «Para inmobiliarias» se
  estampa (`Stamp.tsx`) y «Todos los avisos incluyen» son cuatro mini láminas con su bucle (`Plates.tsx`: 360°, maqueta,
  plano, recorrido), que corren solo mientras se ven.
- **Visor 3D:** el motor se arma por etapas de verdad (`createEngineStaged`: geometría, GPU, sombras del sol) y el portal
  lo dibuja como obra sobre el plano: plano → paredes → muebles → luz, cada etapa cuando termina (mínimo 220 ms en pantalla
  para que se lea). El visor lleva la piel del portal (`skin="portal"`, que sale de `look="portal"`): íconos propios, modos
  como un segmentado marfil, bronce en lugar de ámbar. El tour 360 sigue igual.
- **Subasta compartida** (`lib/homes/auctionClock.ts`): cada lote tiene sesiones una detrás de otra, generadas con una semilla
  (el aviso y el número de sesión), así que la banda de la portada, la página de subastas y la sala muestran lo mismo en
  cualquier dispositivo. `LiveLot` (en `LiveAuction.tsx`) dibuja el reloj en anillo (dos medias lunas que giran, solo
  `rotate`), la oferta actual que entra desde abajo y quién la hizo; avanza una vez por segundo solo mientras se ve. «Entrar
  a la sala» se suma a la sesión en curso con los mismos postores y topes; si está cerrada, abre una nueva. Sigue siendo una
  simulación y lo dice.
- `formatMoney` vive en `lib/homes/money.ts` para que las piezas que solo muestran un precio no carguen las casas enteras.

## Páginas

- `/<idioma>/propiedades/` — portada con la foto y el buscador encima (Comprar / Alquilar / Subastas, tipo, ambientes, barrio),
  resultados con **mapa ilustrado** de Lumen (ciudad ficticia: fijo al costado desde 1100 px, «Lista / Mapa» en celular; pasar
  por una tarjeta marca su precio en el mapa), el **buscador que conversa** (abajo), la banda de subastas en vivo, «así se ve
  cada aviso» y el pedido por WhatsApp. Todo filtra en el navegador; `#comprar` y `#alquilar` abren con esa operación.
- `/<idioma>/propiedades/<id>/` — el aviso: galería (mosaico; en celular se desliza) con botones que abren el visor en cada modo,
  visor 3D con tres modos, ficha, descripción y características, ubicación en el mapa, otras propiedades, **plano completo**
  (medidas, superficie por ambiente, puertas, ventanas y muebles) con la tabla de ambientes, imágenes, y a un costado el precio o
  la **sala de subasta** (`#subasta`), la inmobiliaria ficticia y «Quiero un portal así» (WhatsApp). En celular, el precio o la
  subasta van antes del plano.
- `/<idioma>/propiedades/subastas/` — cómo funciona (recorrer, entrar a la sala, ofertar) y las propiedades en subasta, cada una
  con el enlace a su sala.
- Desde la home (pie), el tour 360 y entre las páginas del portal (`PortalLink`, que conserva `moneda` y `utm_*` como `siteHref`).

## El buscador que conversa (`components/portal/Finder.tsx`, `lib/homes/concierge.ts`)

«Contanos qué buscás»: **guiado, con guion fijo, sin modelo** (como el chat de la demo: no se escribe «IA»/«AI»). Pregunta
operación → tipo → ambientes → qué no puede faltar (pileta, balcón, patio, parrilla, jardín, cochera), con botones; o se escribe una
frase («casa con pileta para comprar») que se lee con listas de palabras de `portal.finder.words.*` en cada idioma (palabras
enteras, sin tildes). Responde con las que cumplen todo o, si ninguna, las dos más cercanas con «Le falta: …»; «Verlas en el
listado» aplica lo mismo a los filtros. Piensa y escribe al ritmo del kit (`pace.ts`), un toque muestra el mensaje entero, con
movimiento reducido responde al instante, y lleva el sello «Demostración guionada». Nada se envía.

## El visor (`components/homes/HomeViewer.tsx`)

Se carga solo al tocar «Entrar a la casa» (el motor WebGL2 va por `import()`); nada arranca solo.

1. **Recorrido 360°** — cada ambiente, pasando por las puertas (como `/tour-360/`), con puntos «i» y el plano chico.
2. **Maqueta 3D** — la casa sin techo, para girar y acercar; el nombre de cada ambiente lleva adentro.
3. **Plano y recorrido** — como en el video de referencia: se dibuja una línea sobre el plano (o «Recorrido sugerido») y la cámara
   la **camina a 1,5 m de altura**, mirando hacia donde va; la línea se corta donde toca una pared. Pausa para mirar alrededor,
   seguir, volver a empezar o cambiar el recorrido. Con movimiento reducido no hay caminata: se avanza de a pasos de 1,5 m.

`primary={false}` deja los botones del visor sin acento cuando al lado hay una subasta (el «Ofertar» es el acento de la pantalla).
La galería del aviso cambia el modo con el evento `VIEWER_MODE_EVENT`.

## Las casas (`lib/homes/`)

- `model.ts` — el tipo `Home` (ambientes, aberturas, muebles, sitio, puntos de vista, detalles, recorrido sugerido) y las cuentas
  que comparten el 3D y el plano: paredes, puertas, rutas, recorte del recorrido dibujado, superficies.
- `houses/` — **Casa Aurora** (casa con pileta, venta), **Departamento Mirador** (8.º piso con balcón al río, alquiler),
  **PH Limonero** (PH con patio, subasta) y **Casa Los Álamos** (casa de familia con galería y pileta, subasta).
- `listings.ts` — el aviso de cada casa: operación, precio (USD o pesos), ficha, características, imágenes y, si es subasta, sus
  reglas. La superficie cubierta sale del modelo. **Los precios de estos avisos son de propiedades ficticias**, no ofertas de Eclipse.
- `components/homes/scene.ts` (la casa en triángulos), `engine.ts` (el renderizador), `PlanView.tsx` (el plano en SVG, en tres
  tamaños), `viewerText.ts` (textos del visor desde `homes.*`).
- Una casa nueva: su archivo en `houses/`, sumarla a `HOMES` (`lib/homes/index.ts`) y a `LISTINGS`, sus textos en los tres
  idiomas (`portal.listings.<id>`, `homes.info.<id>`), y renderizar sus imágenes.

## Imágenes

`public/propiedades/<id>/<toma>.webp` (1280 × 800, más una copia de 640) y la portada del tour (`public/tour-360/poster.webp`)
salen del mismo motor. Las del portal usan el look `portal` del motor (`createEngine(canvas, home, 'portal')`: sol más bajo y
cálido, verdes salvia, cielo de la paleta); el visor del aviso también (`HomeViewer look="portal"`). El tour 360 y su portada
siguen con `classic`. El script también escribe los placeholders borrosos (24 px, en `lib/homes/stills.json`); cada foto del
portal se dibuja con `Still` (`components/portal/Still.tsx`: `srcset`, `sizes` y el placeholder de fondo) a partir de
`still('<id>/<toma>')` o `still('hero')` (`components/portal/data.ts`).

```
node scripts/homes-stills.mjs           # todas
node scripts/homes-stills.mjs alamos    # una
```

**Si cambia una casa, la escena o el motor, se vuelven a renderizar.** Las fotos dicen «Imágenes del modelo 3D».

## La subasta (`components/portal/AuctionRoom.tsx`)

Simulada en el navegador y presentada como simulación. «Entrar a la sala» la abre con dos ofertas iniciales y el reloj (3 minutos).
Los postores ficticios (paletas numeradas) ofertan a intervalos al azar, cada uno hasta un tope propio, más rápido cerca del final.
Cada oferta sube al menos el incremento; una oferta en los últimos 30 segundos vuelve el reloj a 30 segundos (nadie gana por un
segundo); bajo el precio de reserva termina sin venta. Las ofertas del visitante no van a ningún lado. Movimiento reducido: sin
parpadeo ni destello.

## Pruebas

- `tests/homes.test.ts` — cada casa: ambientes alcanzables por puertas, aberturas en paredes, muebles dentro de su ambiente,
  recorrido sugerido sin cortes, la escena se arma.
- `tests/portal.test.ts` — un aviso por casa, imágenes y portada en disco, ficha que coincide con el plano, cada aviso en el mapa
  (lejos de los bordes y de los demás), subastas que pueden terminar con y sin venta, textos en los tres idiomas, «Demo», sin «IA».
- `tests/concierge.test.ts` — el buscador que conversa: lee frases (palabras enteras), ordena por lo que falta y entiende sus
  propios ejemplos en los tres idiomas.
- `scripts/hostinger-smoke.sh` — el portal y un aviso en subasta responden, con `noindex`.
