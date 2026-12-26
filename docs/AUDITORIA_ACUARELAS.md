# Herbario de Florería Neni

[Ver las 15 láminas](../apps/storefront/public/images/botanical/acuarela) · [Campánula suelta](acuarelas/campanula-iris.svg) · [Generador](../scripts/neni-watercolors.mjs)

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

Los tallos de las líneas 280 y 301 terminaban en `160 603` y `74 139`. Ambas campánulas **sí estaban conectadas**. El problema era la mezcla de campánulas y malvas en una misma planta. Se retiraron esos dos pedúnculos y las dos instancias, también en la capa fija del catálogo. Las nuevas flores de seis sépalos se unen en `162 891` y `75 266`. Al cambiar una lámina hay que actualizar sus capas para que coincidan el herbario y la tienda.

## Revisión de las 15 láminas

| Lámina | Qué se verificó o cambió |
| --- | --- |
| Clemátide | Dos corolas violetas, dos capullos y hojas en las curvas del tallo. Las campánulas se conservan aparte. |
| Enredadera | Seis jazmines. Se añadieron pedúnculos para las flores pequeñas en `100 964` y `154 329`. |
| Jazmín | Se prolongó el tallo hasta la flor central en `175 112`. Los brotes cuelgan de la rama. |
| Campánulas | Tres cálices llegan a sus respectivos tallos curvos. Un capullo sustituye a la rama de bayas. |
| Malvas | Tres flores de cinco pétalos y un capullo del mismo tono. |
| Anémona, cosmos y bruma | Las bayas parten de la base como varas independientes. En Bruma se comprueba la unión de las 34 florecillas. |
| Peonía | El follaje lateral gira desde su unión. La corola permanece anclada. |
| Sauce y olivo | Las hojas nacen de puntos de la curva. La base de ambas ramas está en `90 308`. |
| Ramillete, esquina y guirnalda | Arreglos mixtos de tallos individuales. Las flores se dibujan delante del follaje móvil. |
| Pradera | Once flores fijas. Cuatro tallos independientes se mueven detrás del borde en la portada. |

## Edición y comprobaciones

1. Editar [neni-watercolors.mjs](../scripts/neni-watercolors.mjs). `stem` dibuja una curva cuadrática y registra su extremo. `at(t)` da la posición y la tangente sobre la curva. `blossom` comprueba la unión y la documenta en XML. Las motas de pigmento son salpicaduras intencionadas.
2. Ejecutar `node scripts/neni-watercolors.mjs` y `pnpm neni:test:frontend-v3`. El generador vuelve a escribir los SVG y `plantas.css`. Conservar cualquier cambio manual en el generador.
3. Abrir `/images/botanical/acuarela/coleccion.html` en la tienda. Probar las 15 miniaturas. El enlace abre el SVG completo estático. La interacción vive en la página y el SVG puede reutilizarse sin JavaScript.
4. Probar el desplazamiento vertical con un dedo y el zoom con dos. La brisa usa eventos pasivos. El gesto mueve las ramas cercanas durante menos de dos segundos. Los pétalos se pintan al primer gesto y se reutilizan, hasta dos por sección con puntero grueso y tres con puntero fino. La pradera se detiene fuera de vista. Abrir una ficha o cambiar de pestaña suspende la animación ambiental.
5. Comprobar la versión estática con movimiento reducido. También se usa cuando faltan las API necesarias, cuando el navegador informa ahorro de datos o cuando informa como máximo dos núcleos lógicos o 2 GB de memoria. Estas señales son orientativas. La animación se ejecuta en el navegador y no genera peticiones periódicas a Medusa.

Para cambiar el disco verde del favicon, editar [neni-favicon.mjs](../scripts/neni-favicon.mjs) y ejecutar `node scripts/neni-favicon.mjs` con Inkscape e ImageMagick. El ranúnculo procede del sello y el ICO incluye siete tamaños de 16 a 256 px.
