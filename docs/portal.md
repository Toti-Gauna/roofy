# Portal de propiedades en 3D (`/<idioma>/propiedades/`)

Demo de un portal de avisos inmobiliarios para mostrarle a una inmobiliaria lo que Eclipse puede armarle: cada aviso se **recorre**
en vez de solo mirarse. Todo es ficticio y lo dice («Demo» en la barra, en cada tarjeta, en el visor y en la sala de subasta): las
cuatro propiedades, la inmobiliaria que publica (**Lumen Propiedades**) y los postores. La única acción real es WhatsApp; no se
envía ningún dato (ni consultas ni ofertas).

Nombre a la vista: **«Eclipse» + «propiedades»** (provisorio, ver `docs/decisiones-abiertas.md`). Es un portal propio: no usa el
nombre, la marca ni el aspecto de ningún portal existente.

## Páginas

- `/<idioma>/propiedades/` — buscador (operación, tipo, ambientes, orden; todo en el navegador), tarjetas con la foto o, con su
  interruptor, el plano; aviso de subastas, «por qué este portal» y el pedido por WhatsApp (el ámbar de la pantalla).
- `/<idioma>/propiedades/<id>/` — el aviso: visor 3D con tres modos, ficha, descripción y características, **plano completo**
  (medidas, superficie por ambiente, puertas, ventanas y muebles) con la tabla de ambientes, imágenes, y a un costado el precio o
  la **sala de subasta** (`#subasta`), la inmobiliaria ficticia y «Quiero un portal así» (WhatsApp). En celular, el precio o la
  subasta van antes del plano.
- `/<idioma>/propiedades/subastas/` — cómo funciona (recorrer, entrar a la sala, ofertar) y las propiedades en subasta, cada una
  con el enlace a su sala.
- Desde la home (pie), el tour 360 y entre las páginas del portal (`PortalLink`, que conserva `moneda` y `utm_*` como `siteHref`).

## El visor (`components/homes/HomeViewer.tsx`)

Se carga solo al tocar «Entrar a la casa» (el motor WebGL2 va por `import()`); nada arranca solo.

1. **Recorrido 360°** — cada ambiente, pasando por las puertas (como `/tour-360/`), con puntos «i» y el plano chico.
2. **Maqueta 3D** — la casa sin techo, para girar y acercar; el nombre de cada ambiente lleva adentro.
3. **Plano y recorrido** — como en el video de referencia: se dibuja una línea sobre el plano (o «Recorrido sugerido») y la cámara
   la **camina a 1,5 m de altura**, mirando hacia donde va; la línea se corta donde toca una pared. Pausa para mirar alrededor,
   seguir, volver a empezar o cambiar el recorrido. Con movimiento reducido no hay caminata: se avanza de a pasos de 1,5 m.

`primary={false}` deja los botones del visor sin ámbar cuando al lado hay una subasta (el «Ofertar» es el ámbar de la pantalla).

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

`public/propiedades/<id>/<toma>.webp` (1280 × 800) y la portada del tour (`public/tour-360/poster.webp`) salen del mismo motor:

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
- `tests/portal.test.ts` — un aviso por casa, imágenes en disco, ficha que coincide con el plano, subastas que pueden terminar con
  y sin venta, textos en los tres idiomas, «Demo», sin «IA».
- `scripts/hostinger-smoke.sh` — el portal y un aviso en subasta responden, con `noindex`.
