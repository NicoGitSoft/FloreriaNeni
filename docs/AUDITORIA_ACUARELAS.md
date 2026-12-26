# Herbario de Florería Neni

[Ver las 18 láminas](../apps/storefront/public/images/botanical/acuarela) · [Campánula suelta](acuarelas/campanula-iris.svg) · [Generador](../scripts/neni-watercolors.mjs)

## Cómo copiar la campánula

![Campánula iris](acuarelas/campanula-iris.svg)

En la [clemátide original de 92e4a83](https://github.com/NicoGitSoft/FloreriaNeni/blob/92e4a83/apps/storefront/public/images/botanical/acuarela/clematide.svg#L247-L306), las dos flores colgantes eran instancias de la misma figura. El grupo `bell-iris` ocupaba las líneas 247–262. La línea 304 dibujaba la inferior y la 306, la superior.

```xml
<!-- Línea original 304 -->
<g transform="translate(160 603) rotate(15) scale(1.18 1.18)"><use href="#bell-iris"/></g>
<!-- Línea original 306 -->
<g transform="translate(74 139) rotate(20) scale(0.88 0.88)"><use href="#bell-iris"/></g>
```

Para usarlas en otra ilustración, copia una sola vez el contenido de `<defs>` de [campanula-iris.svg](acuarelas/campanula-iris.svg) al bloque `<defs>` de destino. Si ya existen los mismos identificadores de pigmentos, evita duplicarlos. El archivo suelto contiene la flor y sus tres degradados, además del filtro de papel. También se puede usar directamente como imagen.

`translate(x y)` sitúa el cáliz en el extremo del tallo. `rotate` inclina la corola y `scale` ajusta el tamaño. En XML se puede ocultar una instancia con un comentario.

```xml
<!-- <g transform="translate(74 139) rotate(20) scale(0.88 0.88)"><use href="#bell-iris"/></g> -->
```

Los tallos de las líneas 280 y 301 terminaban en `160 603` y `74 139`. Ambas campánulas **sí estaban conectadas**. El problema era la mezcla de campánulas y malvas en una misma planta. Se retiraron esos dos pedúnculos y las dos instancias, también en la exportación para impresión. Las nuevas flores de seis sépalos se unen en `162 891` y `75 266`. Al cambiar una lámina hay que actualizar sus capas para que coincidan el herbario y la tienda.

## Revisión de las 18 láminas

| Lámina | Qué se verificó o cambió |
| --- | --- |
| Clemátide | Dos corolas violetas, dos capullos y hojas en las curvas del tallo. Las campánulas se conservan aparte. |
| Enredadera | Seis jazmines. Se añadieron pedúnculos para las flores pequeñas en `100 964` y `154 329`. |
| Jazmín | Se prolongó el tallo hasta la flor central en `175 112`. Los brotes cuelgan de la rama. |
| Campánulas | Tres cálices llegan a sus respectivos tallos curvos. Un capullo sustituye a la rama de bayas. |
| Malvas | Tres flores de cinco pétalos y un capullo del mismo tono. |
| Anémona, cosmos y bruma | Las bayas parten de la base como varas independientes. En Bruma se comprueba la unión de las 34 florecillas. |
| Peonía | Los dos brazos tienen hojas finas y se flexionan desde su unión. La flor sigue al tallo con algo más de inercia. |
| Sauce y olivo | Las hojas nacen de puntos de la curva. La base de ambas ramas está en `90 308`. |
| Ramillete y esquina | Arreglos mixtos de tallos individuales. Las flores se dibujan delante del follaje móvil. |
| Guirnalda de durazno y jazmín | Los dos brazos tienen las mismas 13 hojas finas. La simetría de media vuelta respecto a `425 114` mantiene la curva en S. Las ramas de bayas conservan sus colores. |
| Glicina | Cuatro racimos de 12, 17, 13 y 23 florecillas unidas a sus curvas. Se estrechan hacia la punta. |
| Amapolas | Dos corolas de cuatro pétalos exteriores y tres interiores, con un capullo inclinado. |
| Azahar | Tres flores de cinco pétalos, hojas y dos capullos sobre una rama de cítrico. |
| Pradera | Once flores móviles con el recorte fijo. El gesto recorre los 99 tramos de la lámina y los cuatro tallos adicionales del cierre, incluso si comienza en un extremo. |

### Cómo se revisó cada planta

En la peonía, las malvas, la bruma, el jazmín, la enredadera y la clemátide se mezclaban hojas muy anchas y muy finas en una misma planta. Se unificó la proporción dentro de cada familia de ramas con pequeñas variaciones entre hojas. Los arreglos conservan la diversidad entre plantas independientes.

Las [pruebas de la tienda](../scripts/neni-v3-smoke.test.mjs) recorren cada rama hasta la raíz. Comprueban el tipo de flor indicado en los comentarios XML y la dispersión de la proporción de las hojas por raíz. Para contrastar el dibujo con el movimiento cuentan los trazos de tallo en los SVG y simulan 91 instantes de una ráfaga. En las 18 láminas se comprueban la flexión de 289 tramos y las uniones de 682 hojas, capullos, bayas y florecillas.

En el cierre se compara el movimiento ambiental con el mismo instante al añadir una ráfaga, hacia la derecha y hacia la izquierda. Así se detecta si una rama se mueve sola pero ignora al visitante. Las hojas siguen la tangente y ceden un poco más al pasar el aire. La raíz queda en su sitio. La flor se traslada con la punta del tallo, conservando su inclinación original.

### Nitidez al ampliar y movimiento de las corolas

Antes, en la enredadera de 109 píxeles CSS de ancho, el lienzo de las ramas medía 122 píxeles en la prueba a densidad 1. Al ampliar la página a 3,9× se veían los píxeles de ese lienzo. Las flores se habían exportado como una sola capa fija. El motor deformaba los tallos para que acabaran siempre en el mismo sitio.

Ahora [plant-svg.js](../apps/storefront/public/js/plant-svg.js) usa las curvas de la propia lámina. Un atributo `data-stem` identifica cada curva y `data-piece` relaciona las hojas, brotes, bayas y flores diminutas con su posición en ella. El grupo `data-bloom` lleva el índice del tallo de su flor. Las 45 corolas grandes conservan el pincel y los filtros originales en vistas SVG independientes. Las 34 florecillas de Bruma siguen sus pedúnculos mediante `data-piece`. Los archivos con sufijo `-fija` siguen disponibles para impresión.

Para verificarlo, ampliar la enredadera hasta distinguir las nervaduras. Deslizar un dedo sobre las flores. El centro de cada jazmín y el cáliz de cada campánula deben seguir a su tallo. En el cierre, observar los pétalos inferiores en ambos extremos del recorrido. El marco recorta la composición después de mover las flores completas. La prueba en Chromium y WebKit comparó las coordenadas en pantalla de cada corola y su tallo con tolerancia de un píxel CSS.

## Brisa al recorrer la página

[floral-scenes.js](../apps/storefront/public/js/floral-scenes.js) observa cada lámina en la zona visible por debajo del encabezado. Se lanza una ráfaga al entrar. Para repetirla con el desplazamiento hay que salir y volver a entrar. El sentido cambia al subir y bajar. Al filtrar productos, el observador también registra los separadores nuevos. El ratón y el tacto siguen actuando de forma local.

La tienda tiene una sola capa de partículas. Con puntero grueso hay hasta ocho hojas o pétalos y seis destellos. Con puntero fino hay hasta catorce y once, respectivamente. Cada vuelo termina por sí solo. Al avanzar el 30 % de la altura de la ventana se reutilizan los elementos que ya terminaron. En el herbario se prueban las plantas sin esta capa ambiental.

## Edición y comprobaciones

1. Editar [neni-watercolors.mjs](../scripts/neni-watercolors.mjs). `stem` dibuja una curva cuadrática y registra su extremo. `at(t)` da la posición y la tangente sobre la curva. `blossom` comprueba la unión y la documenta en XML. Las motas de pigmento son salpicaduras intencionadas.
2. Ejecutar `node scripts/neni-watercolors.mjs` y `pnpm neni:test:frontend-v3`. El generador vuelve a escribir los SVG completos, sus capas, `plantas.css`, `pigmentos.svg` y `ramas.json`. Conservar cualquier cambio manual en el generador.
3. Abrir `/images/botanical/acuarela/coleccion.html` en la tienda. Probar las 18 miniaturas. El enlace abre el SVG completo estático. La interacción vive en la página y el SVG puede reutilizarse sin JavaScript.
4. Probar el desplazamiento vertical con un dedo y el zoom con dos. La brisa usa eventos pasivos. El gesto recorre la composición durante unos tres segundos. Para ver el cambio de dirección, esperar a que la primera onda se disipe y volver a pasar el dedo en sentido contrario. Los pétalos se pintan al primer gesto y se reutilizan, hasta dos con puntero grueso y tres con puntero fino. La pradera conserva una brisa suave cuando está visible y se detiene fuera de vista. Abrir una ficha o cambiar de pestaña suspende la animación ambiental.
5. Comprobar la versión estática con movimiento reducido. También se usa cuando faltan las API necesarias, cuando el navegador informa ahorro de datos o cuando informa como máximo dos núcleos lógicos o 2 GB de memoria. Estas señales son orientativas. La animación se ejecuta en el navegador y no genera peticiones periódicas a Medusa.

Para cambiar el disco verde del favicon, editar [neni-favicon.mjs](../scripts/neni-favicon.mjs) y ejecutar `node scripts/neni-favicon.mjs` con Inkscape e ImageMagick. El ranúnculo procede del sello y el ICO incluye siete tamaños de 16 a 256 px.
