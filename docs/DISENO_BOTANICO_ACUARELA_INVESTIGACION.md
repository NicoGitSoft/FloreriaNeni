# Investigación de diseño botánico y acuarela

Fecha de consulta: 22 de diciembre de 2026.

## Sello vectorial y herbario de la tienda

El [sello de Florería Neni](../apps/storefront/public/images/Logos/Floreria-Neni.svg)
parte del logo original. El grosor del trazo cambia al girar la N. Los remates se abren
en trazos finos que simulan cerdas. Letras, flor y enredadera comparten curvas
y degradados sin filtros de ruido ni texturas de mapa de bits. El punto de la i queda libre. Su salida
forma un tallo y dos hojas bajo la copa del ranúnculo. Las capas de pétalos
coral y durazno dejan asomar el centro verde por encima de la mitad de la flor.

Para estudiar el pincel seco se consultaron [las cerdas de Krita](https://docs.krita.org/en/reference_manual/brushes/brush_engines/bristle_engine.html),
[la textura de papel](https://docs.krita.org/en/reference_manual/brushes/brush_settings/texture.html), [la dinámica de GIMP](https://docs.gimp.org/3.0/en/gimp-tool-dynamics.html),
[MyPaint](https://github.com/mypaint/libmypaint) y [la pluma caligráfica de Inkscape](https://inkscape-manuals.readthedocs.io/en/latest/calligraphy-tool.html).
Los trazos son SVG locales. No se descargan pinceles ni motores en el navegador.

El [favicon vectorial](../apps/storefront/public/favicon.svg) muestra únicamente
la flor sobre un disco verde bosque con las esquinas transparentes. Para modificarla, editar el grupo
`ranunculus` del sello y conservar sus degradados dentro del propio grupo.
Desde la raíz, ejecutar `node scripts/neni-favicon.mjs` con Inkscape e ImageMagick
instalados. Esto genera el SVG y el ICO de 16, 24, 32, 48, 64, 128 y 256 px.
Actualizar el identificador de caché en las páginas Astro y en el herbario.

El [herbario](../apps/storefront/public/images/botanical/acuarela/coleccion.html)
reúne 18 láminas. Para cambiar una flor, editar `scripts/neni-watercolors.mjs`
y ejecutar `node scripts/neni-watercolors.mjs`. El generador también actualiza
las láminas estáticas y sus proporciones en `brisa/plantas.css`, las curvas y
uniones en `brisa/ramas.json` y las muestras de acuarela en `brisa/pigmentos.svg`.
La tienda anima las curvas del SVG original. Cada flor se desplaza con la punta
de su tallo en una vista SVG independiente. El muestrario de pigmentos queda
disponible para ilustración.
La ilustración completa se conserva si el dispositivo no puede animarla. En la
[auditoría de las acuarelas](AUDITORIA_ACUARELAS.md) están las líneas de XML
que cambiaron y la campánula lista para reutilizar.

En pantallas de hasta 760 px las ramas laterales dejan paso a ilustraciones
entre grupos de dos ramos. Al final de la página, la brisa recorre las ramas
de toda la pradera y los cuatro tallos posteriores con las flores completas dentro
de un marco de recorte fijo. Comprobar la respuesta al ratón y al tacto, el movimiento
reducido y las ilustraciones al buscar y ordenar. Ejecutar
`pnpm neni:test:frontend-v3` para revisar los vínculos, las miniaturas, las
referencias internas del SVG y los tamaños del ICO.

## Movimiento de las ramas

Se tomaron dos ideas de *GPU Gems 3*. El [capítulo 6](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees) relaciona la respuesta de las ramas con su estructura y rigidez. El [capítulo 16](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis) separa la flexión de la planta del movimiento de detalle de las hojas.

La [implementación para Neni](../apps/storefront/public/js/branch-motion.js) es una aproximación bidimensional. Una onda atraviesa la ilustración en la dirección del gesto. La longitud, el ancho y la orientación de cada tramo modulan su respuesta. Un breve retroceso amortiguado evita que el follaje se detenga de golpe. Las ramas secundarias siguen la curva de su rama madre. El cierre comparte un reloj y una posición horizontal común, incluso cuando una planta aparece reflejada.

## Dirección recomendada para Neni

La dirección que mejor encaja con la marca es una acuarela editorial ligera.
Debe conservar espacios de papel, transparencias superpuestas y colores
desaturados. Las ramas pueden tener una línea cálida muy tenue, pero el borde no
debe funcionar como contorno principal. El volumen debe venir de la mezcla de
capas, gradientes y acumulación de pigmento.

La familia visual debería tener al menos estas cuatro formas para evitar que el
dashboard repita una sola flor.

1. Ramas finas con hojas alternadas, similares a olivo, eucalipto y sauce.
2. Flores abiertas con cuatro a ocho pétalos, similares a amapola, cosmos y
   anémona.
3. Flores densas con pétalos superpuestos, similares a peonía y rosa de jardín.
4. Rellenos ligeros con ramificaciones y flores pequeñas, similares a
   gypsophila y espigas.

## Fuentes revisadas

| Fuente | Licencia observada | Utilidad | Decisión |
| --- | --- | --- | --- |
| [watercolor-svg](https://github.com/ABYR1206/watercolor-svg) | MIT | Generación determinista de SVG con bordes fractales, capas de baja opacidad, multiply, granulación y filtros SVG. Tiene formas de hibisco, amapola, peonía, cosmos y magnolia. | Usar como referencia técnica para el motor de acuarela. No copiar sus salidas sin agregar atribución MIT si se reutiliza código. |
| [@nbot/flowers](https://github.com/nickbling/flowers) | MIT | Flores SVG deterministas a partir de una semilla. Mantiene una anatomía coherente entre especies y evita que cada render sea una copia. | Candidato para estudiar la arquitectura de semillas y especies. La integración directa requiere revisar peso y API. |
| [BLOOM](https://github.com/buildwithsabba/bloom) | MIT | Motor procedural con rosas, girasoles, peonías, tulipanes, amapolas, flores silvestres y gypsophila. Describe una ruta de render ligera para teléfonos. | Referencia para variedad, capas de profundidad y reducción de geometría en móviles. No trasladar su escena completa al dashboard. |
| [nonflowers](https://github.com/LingDong-/nonflowers) | MIT | Generación procedural de plantas y flores inexistentes. Es la referencia usada por Flower Vault. | Referencia para ramas y disposición botánica, no como biblioteca visual final. |
| [Flower Vault](https://github.com/1999AZZAR/flower-vault) | MIT | Sintetiza plantas con hojas, tallos, venación y pigmento por semilla. | Referencia para una composición de rama completa y para reproducibilidad. Revisar atribuciones de nonflowers si se usa código derivado. |
| [Florii](https://github.com/pradhan-not-found/florii) | MIT declarado | Colección de flores pintadas para web. El propio proyecto separa la licencia de sus recursos de terceros. | Solo referencia visual hasta verificar cada recurso individual. |
| [Watercolor Studio](https://github.com/xiaodev0-star/watercolor-Studio) | Sin licencia declarada en el repositorio consultado | Generador React con feTurbulence, feDisplacementMap, semillas y variantes por lote. | No reutilizar código ni archivos sin permiso. Sirve para validar la técnica de filtros y la idea de generar una plancha de variantes. |
| [this-ornament-does-not-exist](https://github.com/benzlokzik/this-ornament-does-not-exist) | AGPL-3.0 | Motor procedural de ornamentos Art Nouveau. | No integrar en la tienda sin una revisión legal específica. Puede orientar la silueta de ramas ornamentales. |
| [Photo2svg](https://github.com/robottini/Photo2svg) | MIT | Convierte fotografías a SVG plano para plotters de acuarela. | No es adecuado como motor de manchas suaves para pantalla, pero resulta útil para estudiar simplificación de siluetas. |

## Hallazgos técnicos

### Lo que produce una acuarela convincente

El proyecto watercolor-svg separa el efecto en capas con funciones distintas.
La observación útil para Neni es que una línea uniforme alrededor de todo el
pétalo se lee como tinta. La textura debe aparecer de forma intermitente y el
centro debe ser más pigmentado sin convertirse en una mancha opaca.

La implementación recomendada para el dashboard es esta.

- Siluetas SVG con curvas Bézier y puntos de unión explícitos entre tallo,
  pecíolo y hoja.
- Dos o tres rellenos por pétalo con opacidades entre 0.08 y 0.28.
- Gradiente radial o lineal desde un centro más profundo hacia un borde claro.
- feTurbulence con poca intensidad para el grano de papel.
- feDisplacementMap con una escala pequeña para evitar el borde mecánico.
- mix-blend-mode: multiply solo en las capas de pigmento.
- Ausencia de contorno oscuro continuo. Si se necesita definición, usar una
  línea parcial de baja opacidad en una vena o en el lado de sombra.

### Lo que conviene evitar

- SVG de 2 a 5 MB por decoración. El propio watercolor-svg advierte que sus
  composiciones con cientos de paths crecen rápidamente.
- Un filtro aplicado al SVG raíz que fuerce a repintar toda la escena mientras
  se mueve.
- Aleatoriedad sin semilla. Hace que la composición cambie en cada recarga y
  dificulta verificar errores de unión.
- Hojas sueltas. Cada hoja debe compartir un punto de inicio con una rama o
  pecíolo visible.
- Recursos de bancos sin licencia por archivo o con licencia agregada que no
  cubra fotografías, fuentes o SVG individuales.

## Estado actual del proyecto

- Las 18 láminas en `apps/storefront/public/images/botanical/acuarela/` funcionan como SVG autónomos y admiten animación en la tienda y el herbario.
- `plant-svg.js` dibuja ramas y flores en SVG. `botanical-wind.js` reserva Canvas2D para los pétalos sueltos, hasta dos con puntero grueso y tres con puntero fino. Las hojas, pétalos y destellos ambientales se animan con la API de animaciones web.
- El test scripts/neni-v3-smoke.test.mjs exige que atelier-bloom.svg tenga
  exactamente dos hojas. Esa restricción protege el diseño actual del hero,
  por lo que la expansión debería usar nuevas variantes o actualizar el test
  junto con el cambio visual.
- El dashboard administrativo del taller está en
  apps/backend/src/admin/routes/taller/page.tsx y hoy usa CSS inline sin una
  decoración botánica.

## Propuesta inicial de implementación (referencia histórica)

1. Crear un pequeño catálogo local de SVG originales en
   apps/storefront/public/images/botanical/ con tres ramas y tres flores.
2. Usar una semilla por ubicación para que las variaciones sean reproducibles.
3. Mantener atelier-bloom.svg para las zonas que dependen del contrato visual
   actual y añadir variantes para el catálogo, el quick view y el dashboard del
   taller.
4. Aumentar la densidad visible de hojas y pétalos de forma adaptativa. En
   teléfonos se debe reducir la cantidad de nodos y filtros, conservando la
   silueta y las manchas principales.
5. Añadir una cabecera ilustrada y manchas de acuarela al dashboard del taller.
   La decoración debe quedar detrás del contenido y no reducir contraste,
   legibilidad ni accesibilidad.
6. Ejecutar el smoke test, typecheck y build. Si se modifica la composición
   existente, actualizar el test para describir la nueva intención visual.

## Selección inicial de paleta

La paleta debe partir de los tonos ya usados por Neni y sumar variaciones de
acuarela, no colores saturados nuevos.

| Familia | Colores de referencia | Uso |
| --- | --- | --- |
| Rosa arcilla | #B86F78, #E7B5AE, #F4DED3 | Pétalos principales y lavados suaves |
| Vino apagado | #6D3040, #8C4F5B, #C68D91 | Centros, acentos y texto floral |
| Verde salvia | #65765A, #AAB89A, #D9E0C9 | Tallos, hojas y manchas de fondo |
| Azul lavanda | #7D84A8, #B5B9D4, #E0DDED | Variantes de anémona y cosmos |
| Ocre papel | #B78B4A, #E0C18D, #F4E7C9 | Estambres y pequeños puntos de luz |

Esta investigación no incorpora recursos de terceros al proyecto. Las URLs
anteriores sirven como referencias verificables para el diseño y la selección
de licencias.
