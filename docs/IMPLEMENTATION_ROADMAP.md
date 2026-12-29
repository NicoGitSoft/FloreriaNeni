# Neni — Implementation Roadmap

**Rama de la tienda:** v3.1
**Arquitectura:** Astro + React + Medusa + PostgreSQL + Redis  
**Documento funcional:** `docs/NENI_PRODUCTION_LOGIC.md`

---

## Inteligencia de negocio · v3.1

- [x] [Piloto Oracle, Docker y Telegram](ORACLE_TELEGRAM_NENI.md) con tienda opcional en la misma VM, vinculación privada, vista previa local y resumen diario desactivado por defecto.
- [ ] Comprobar despliegue nativo en A1, restaurar fuera del origen y confirmar con Denise la cuenta, el destinatario y las políticas de acceso antes de publicar.
- [x] [Guía, pruebas y capturas](INTELIGENCIA_NENI.md) del panel privado de Medusa en `/app/inteligencia`. Comercial, navegación voluntaria, galería, entrega, taller y calidad.
- [x] Ingesta acotada por canal y retención independiente de órdenes. Historial de insumos transaccional, lote opcional al recibir y costo por movimiento.
- [x] Caso Pink Neni, caída y reintento, verificación en PostgreSQL, rechazo y retiro del permiso, sesión vencida y vitrina sin API.
- [ ] Habilitar medición real solo tras revisar la base legal, condiciones del aviso, retención, operadores y configuración del proxy. No se habilitó en producción.
- [ ] Conectar la preparación a la línea de pedido y conciliar costos, promociones y gastos publicitarios. Reemplazar el inventario lab-1 por inventario real con vencimientos.
- [ ] Validar asociación con órdenes y capturas cuando exista pago autorizado. Probar portadas con aprobación independiente y muestra suficiente.

## Alojamiento en Chile · 28 de diciembre de 2026

- [x] [Comparativa, modelo de costos y escenarios](HOSTING_NENI.md) con tráfico y prueba local de API.
- [x] [Retiro de copia cifrada por SFTP y ensayo de recuperación](RECUPERACION_NENI.md) con cliente ficticio, identidad, carrito, foto y pedido de prueba del módulo Order. Arranque de disco de prueba x86 en QEMU por separado.
- [ ] Antes de ventas dinámicas, verificar orden, pago simulado, archivado WAL fuera del host, alertas y recuperación completa en una VM distinta. Cronometrar y conciliar.
- [x] Vitrina estática opcional desde Medusa para recibir consultas por WhatsApp en Pages sin VM permanente.
- [x] [Guía de despliegue](PRODUCTION_CHILE_GUIDE.md), separación de API y panel, volumen de fotos y ensayo de copia cifrada con restauración de laboratorio.
- [ ] Validar requisitos de venta, publicar la vitrina aprobada, instrumentar canales y medir cuatro semanas en Santiago.
- [ ] Antes de comprar, confirmar cotización final, stock, recuperación y permisos de Docker. Probar imagen de destino, API, panel privado, medios, alertas, carga y restauración externa.
- [ ] Mantener pagos desactivados hasta validar reservas concurrentes, capacidad, despacho, integración, conciliación y documentación tributaria.

## Developer Platform v1

- [x] Codespaces fija Node 22.22.0 y conserva pnpm 10.34.6.
- [x] `pnpm neni:setup` aplica migraciones Medusa y luego ejecuta el bootstrap Neni.
- [x] `pnpm neni:bootstrap` provisiona solo recursos/catálogo Neni validados; no crea fixtures ni stock DEMO.
- [x] `pnpm neni:bootstrap:inventory-demo` crea separadamente los fixtures técnicos de Inventory/BOM para desarrollo o CI efímero.
- [x] La Publishable API Key queda vinculada a `Neni Web` y se escribe en el `.env` ignorado del storefront.
- [x] Scripts raíz usan los package names actuales.
- [x] Workflow CI configura pnpm 10.34.6 antes de Node 22.22.0 y ejecuta las validaciones.
- [x] GitHub Actions completó exitosamente el workflow CI anterior del PR #2.
- [x] Se identificó y corrigió la causa raíz del error `Search index "product" has no active version yet` en DB nueva.
- [x] El bootstrap ahora valida el estado del índice antes de crear productos y usa Medusa’s official search reindex flow cuando es necesario.
- [x] `.devcontainer/devcontainer-lock.json` se versiona para fijar versiones, digests e integridad de las Features de Dev Containers.
- [x] Smoke test de bootstrap limpio con PostgreSQL/Redis efímeros, dos ejecuciones y conteos exactos está implementado en CI.
- [x] GitHub Actions ejecutó exitosamente el workflow CI actualizado con el smoke de bootstrap limpio.
- [ ] Rebuild del Codespace para activar/verificar Node 22.22.0.
- [ ] Una DB ya inicializada con el seed demo conserva esos datos; no se borra ni migra automáticamente.

Para un entorno nuevo: `pnpm neni:setup`, luego `pnpm neni:dev`. El catálogo real se repite con `pnpm neni:bootstrap`; el inventario técnico se crea con `pnpm neni:bootstrap:inventory-demo`. El laboratorio de producción usa `pnpm neni:insumos` o `pnpm neni:lab`.

---

## Tienda, atención y posventa

- [x] [Laboratorio comercial v3.1](LABORATORIO_COMERCIAL.md) con 29 fotos de estudio y sus versiones livianas, galería administrable, español, campaña de preventa, opiniones de ejemplo y consulta del carrito simulado con destinatario y tarjeta.
- [ ] Incorporar selección de variantes y paginación, almacenamiento persistente de fotografías y cálculo de flores por receta sobre pedidos confirmados.

- [x] Sello de Florería Neni, búsqueda por flor y orden por precio o nombre.
- [x] El catálogo ocupa todo el ancho. En las pruebas a 1366 y 1920 px hubo cuatro columnas, a 2400 px seis y a 3500 px nueve. Las tarjetas mantienen su ancho al filtrar.
- [x] [Auditoría de las acuarelas](AUDITORIA_ACUARELAS.md). La clemátide tiene dos flores de una especie. Las ramas de las 18 ilustraciones responden al desplazamiento, al ratón y al tacto. En la pradera se mueven las once flores dentro de un marco fijo.
- [x] Sello con caligrafía curva, ranúnculo inclinado y favicons SVG e ICO derivados de la misma flor. [Herbario de 18 acuarelas](DISENO_BOTANICO_ACUARELA_INVESTIGACION.md) con enredaderas laterales y separadores entre ramos en móvil.
- [x] Contacto por WhatsApp y correo, solicitudes personalizadas, condolencias y dedicatoria en el carrito.
- [x] Galería del taller con integración opcional de Instagram y enlace directo al perfil.
- [x] Confirmación de pedido, invitación personal por producto y moderación de reseñas en Medusa, probadas con transporte simulado.
- [ ] Autorizar la cuenta profesional, revisar fotos reales y validar el correo de colaboraciones.
- [ ] Verificar el dominio remitente, la entrega en una bandeja de prueba y el flujo de pedidos de principio a fin antes de habilitar cobros.
- [ ] Probar en Safari de iPhone físico y comprobar los enlaces a aplicaciones de contacto.
- [ ] Evaluar favoritos sin registro, avisos de reposición por temporada y seguimiento del pedido con enlace personal.

Consulta la [guía de atención, reseñas y configuración](ATENCION_Y_RESENAS.md).

## Estado actual

- [x] PostgreSQL
- [x] Redis desarrollo
- [x] Medusa 2.21.2
- [x] Región Chile / CLP
- [x] Sales Channel Neni Web
- [x] Publishable API Key
- [x] Catálogo de 11 productos
- [x] Precios desde Medusa
- [x] Metadata y composición
- [x] Fotografías locales
- [x] Astro
- [x] React
- [x] Store API conectada
- [x] ProductGrid dinámico
- [x] Especificación de producción
- [x] Carrito real
- [x] Checkout Base sin pagos: datos de contacto y retiro/despacho guardados en Cart vía Medusa.
- [x] `requested_date` persistida como fecha solicitada, sin promesa de disponibilidad.
- [x] Inventory Items y niveles nativos de Medusa para cuatro materiales sintéticos DEMO, marcados como no comerciales.
- [x] BOM/Inventory Kit persistente en una variante fixture `DRAFT` no vendible; productos comerciales siguen sin recetas inventadas.
- [x] `material_buildable_quantity` puro y API Store de inspección de componentes.
- [ ] Materias primas, stock y recetas reales confirmadas por Denise.
- [ ] Production Module
- [ ] Availability Engine
- [ ] `promised_date`, reservas y concurrencia
- [ ] Admin Denise
- [ ] Webpay
- [ ] Producción

---

## Fase 1 — Storefront y carrito

### Acuarelas y experiencia de compra

- [x] Galería automática por ramo, con navegación por mitades de la foto, flechas del teclado y miniaturas. El color sigue a la foto activa.
- [x] Movimiento sutil de las fotografías al pasar el cursor.
- [x] Papel continuo de acuarela y nomeolvides en el catálogo. Polen dorado y plateado con pulsos independientes y hojas detrás de los contenidos. Ver [auditoría del herbario](AUDITORIA_ACUARELAS.md).
- [x] Brisa en las 19 acuarelas al entrar por arriba y por abajo. Hojas, pétalos y destellos desde la portada hasta el pie. En la pradera se suma al movimiento ambiental y cada corola acompaña al tallo.
- [x] Corolas más redondas con centros de manchas translúcidas.
- [x] Comprobar en WebKit y Chromium el movimiento reducido, el tamaño de la ficha y el carrito.
- [ ] Validar la fluidez en un iPhone físico con Safari y un Android de gama media.

#### Cómo revisar la tienda en Cloud

1. Pasar el cursor o el dedo sobre el ramillete. Las ramas ceden por turnos al viento y vuelven al reposo. Repetir en el catálogo. Al abrir una ficha debe detenerse la brisa.
2. Abrir Pink Neni. La segunda foto aparece a los 5,5 segundos. Comparar el marco y los botones. Tocar la mitad izquierda para retroceder o la derecha para avanzar. Elegir una miniatura detiene el carrusel. Volver a tocar la miniatura activa lo reanuda.
3. Con movimiento reducido, comprobar que la galería empieza en pausa y la portada se ve sin pétalos en movimiento.
4. Al final del catálogo, abrir «El herbario de Neni» y volver a los ramos. En móvil, comprobar que hay una ilustración cada dos ramos.
5. En el cierre, recorrer el borde en ambos sentidos. Comprobar que el gesto llega a todas las plantas, que las flores se desplazan sin separarse de sus tallos ni levantar el corte inferior y que luego vuelve la brisa suave. En el pie, comprobar que el sello «Florería Neni» vuelve al inicio y «Elegir un ramo» abre la colección.

La prueba de la ficha se hizo en WebKit y Chromium con pantallas emuladas de 320 × 568, 393 × 750, 740 × 360 y 390 × 844. La altura se mantuvo estable al alternar fotos y Medusa respondió HTTP 200 al agregar al carrito de desarrollo. Sin pago.

#### Auditoría del movimiento

En `c121423` se comprobó el recorrido con desplazamiento vertical sin eventos de puntero en Chromium y WebKit. Las 18 láminas del herbario cambiaron la forma de sus tallos al entrar en pantalla. En el catálogo se probó la entrada desde ambos extremos, el reposo, la pausa del fondo con la ficha abierta y la preferencia de movimiento reducido.

#### Referencia anterior al movimiento por desplazamiento

En la [auditoría de las acuarelas](AUDITORIA_ACUARELAS.md) se comprobó la respuesta al ratón en Chromium y a eventos táctiles simulados en WebKit. Se verificaron las cinco capas de follaje en el cierre y la pausa al abrir la ficha. Falta comprobar dispositivos físicos.

En `9608b27` las 15 láminas se animan con SVG. En la enredadera se comparó el mismo encuadre de 109 píxeles CSS de ancho y zoom de página de 3,9× en Chromium. Se verificó el movimiento de las 40 flores grandes en Chromium y WebKit con ratón o tacto emulado. La prueba incluye volver a la pradera después de cerrar una ficha y activar movimiento reducido.

En Chromium a 1366 × 832 se midió el mismo intervalo de 2,6 segundos de la referencia siguiente. Se contó cada actualización de la primera curva por planta. El movimiento de la pradera se reparte en cinco plantas SVG visibles y no generó tráfico de red durante la medición.

| Vista | Actualizaciones/s por SVG | Hilo principal (ms/s) |
| --- | ---: | ---: |
| Portada en reposo | 0 | 10 |
| Portada con gesto | 60 | 340 |
| Pradera con brisa ambiental | 20 | 215 |
| Pradera con gesto | 30 | 263 |
| Movimiento reducido | 0 | 7 |

El SVG requiere más tiempo del hilo principal que el lienzo de la versión anterior, sobre todo en la portada durante el gesto. En WebKit a 390 × 844, separar las corolas en vistas SVG permitió pasar de unas 8 actualizaciones por segundo en la primera prueba a 20 con brisa ambiental y 27 durante el gesto. Son mediciones en Cloud con emulación, sin datos de autonomía ni de rendimiento en teléfonos físicos.

#### Referencia con el follaje en lienzo

Muestra del commit `427eae1` con Chromium en Cloud a 1366 × 832. Se midieron ventanas de 2,6 segundos con la vista estabilizada. La segunda columna cuenta redibujos por lienzo de ramas, la tercera mide la variación de `Performance.getMetrics().TaskDuration` por segundo para la página completa. No se observaron solicitudes de red en esas ventanas.

| Vista | Redibujos/s por lienzo | Hilo principal (ms/s) |
| --- | ---: | ---: |
| Portada en reposo | 0 | 9 |
| Portada con gesto | 60 | 163 |
| Pradera con brisa ambiental | 20 | 175 |
| Pradera con gesto | 30 | 246 |
| Movimiento reducido | 0 | 11 |

La cadencia observada depende del dispositivo. Las cifras no incluyen el trabajo de la GPU ni miden consumo de batería.

#### Referencia histórica

Las mediciones de la tabla corresponden a la versión anterior con la pradera fija sin tallos móviles. En esa revisión se probó la portada y el cierre con WebKit y Chromium en 390 × 844, 820 × 1180 y 1366 × 768. En cada ancho se verificaron los 17 productos, la pausa, el movimiento reducido, la ausencia de desplazamiento horizontal y el borde inferior fijo.

Comparación en Chromium en Cloud con el commit `eac5f68`. Una ventana de 3,6 segundos por sección tras estabilizar la vista durante 1,6 segundos. Se contaron callbacks de `requestAnimationFrame` por segundo y se calculó el incremento de `Performance.getMetrics().TaskDuration` en milisegundos por segundo. El muestreo incluye el propio instrumento. Las cifras son orientativas.

| Vista | Cuadros/s antes → después | Trabajo del hilo principal, ms/s antes → después |
| --- | ---: | ---: |
| Portada 1366 × 768 | 56 → 60 | 118 → 66 |
| Cierre 1366 × 768 | 9 → 60 | 34 → 39 |
| Portada 390 × 844, CPU ralentizada 4× | 59 → 60 | 390 → 220 |
| Cierre 390 × 844, CPU ralentizada 4× | 45 → 60 | 487 → 121 |

El tiempo del hilo principal excluye el trabajo de GPU y otros procesos. En el cierre de escritorio subió 5 ms/s aunque mejoró la cadencia. Los perfiles emulados no miden batería ni garantizan el rendimiento de un teléfono físico. La brisa se ejecuta en el navegador. No se observaron solicitudes nuevas durante cuatro segundos de animación en reposo. Al aumentar las visitas siguen creciendo las descargas iniciales y las consultas a Medusa. Queda pendiente una prueba de carga concurrente antes de dimensionar producción.

### Funciones de compra

- Cart Medusa real
- Persistencia con cart ID
- Agregar variante
- Cambiar cantidades
- Eliminar producto
- Contador
- Subtotal
- Recuperar carrito después de recargar
- Página/ficha de producto
- [x] Quince acuarelas SVG en `apps/storefront/public/images/botanical/acuarela/`. Abrir `/images/botanical/acuarela/coleccion.html` para comparar las piezas. Para regenerarlas de forma reproducible, editar `scripts/neni-watercolors.mjs` y ejecutar `node scripts/neni-watercolors.mjs` desde la raíz.
- [x] Pétalos en portada, catálogo y sección del taller. La brisa responde a gestos breves, respeta el movimiento reducido y se suspende al cambiar de pestaña. El checkout se mantiene sin animación ambiental. El generador también exporta las capas de `ramillete` y `pradera` en `images/botanical/brisa/`.

---

## Fase 2 — Checkout base

Sin pagos todavía.

- [x] Nombre y apellido
- [x] Email nativo del Cart y teléfono
- [x] Dirección Medusa requerida para despacho; retiro no inventa una dirección.
- [x] Intención de retiro/despacho en metadata del Cart.
- [x] `requested_date` persistida como solicitud, con validación de fecha civil en Chile.
- [x] Validación server-side de Cart, contacto, método y dirección.
- [x] Página `/checkout` con resumen Medusa, recuperación desde Cart y sin completar la orden.
- [ ] Availability Engine y `promised_date` autoritativa.
- [ ] Reservas/concurrencia y Webpay.

---

## Fase 3 — Inventario

- [x] [Producción e insumos en v3.1](LABORATORIO_COMERCIAL.md#producción-compras-y-merma). Medusa conserva 45 niveles de prueba, costos, formatos, temporadas y movimientos. El lote calcula faltantes, consumo y compra por envase para [16 recetas](RECETAS_TALLER.md).
- [x] Merma real y prevista del laboratorio. Cálculo por saldos libres y registro explícito de preparación.

Reutilizar la ubicación existente, sin crear otra:

`Taller Neni`

- [x] Usar Inventory Module de Medusa para Inventory Items y Inventory Levels.
- [x] Crear fixture DEMO de flor/follaje/papel/cinta con SKUs estables, unidad nativa y categoría en `InventoryItem.material`, mediante comando explícito.
- [x] Inicializar niveles sintéticos DEMO en Taller Neni; `pnpm neni:bootstrap` no los crea ni modifica.
- [ ] Cargar materias primas y stock reales de Denise.
- [ ] Activar inventario en variantes comerciales al confirmar sus recetas.
- [ ] Costos unitarios, proveedor, lote y precio histórico; mantenerlos separados de Pricing/precio de venta.

Medusa expone `available_quantity` en sus niveles y `retrieveAvailableQuantity` en Inventory Module. Este slice no crea ni consume reservas.

---

## Fase 4 — Recetas / BOM

- [x] Persistir el BOM DEMO mediante el Inventory Kit nativo de la variante fixture `DRAFT`.
- [x] Guardar `required_quantity` en los links oficiales Variant ↔ Inventory Item; los componentes actuales son requeridos.
- [x] Calcular `material_buildable_quantity` usando cantidades disponibles autoritativas de Medusa.
- [x] Exponer `GET /store/neni/variants/:id/materials` exclusivamente para el producto/variant DEMO y componentes `demo_only`; sin costos/proveedores ni stock real.
- [ ] Confirmar la receta de Silvestre Atardecer, las cantidades provisionales, precios y empaques reales.
- [ ] UI Admin para editar BOM sin código.
- [x] Sustituciones del taller para Ophelia, papeles, follajes y mixes. El kit técnico DEMO se mantiene separado.

Los vínculos del kit DEMO son independientes de la planificación interna. El panel autenticado usa los niveles de Taller Neni. La tienda solo consulta qué diseños están fuera de temporada. Las reservas y los cupos de trabajo siguen pendientes.

---

## Fase 5 — Neni Production Module

Ruta:

`apps/backend/src/modules/production/`

Responsabilidades:

- configuración
- capacidad
- calendario
- tiempos por ramo
- límites diarios
- reservas
- merma
- abastecimiento
- primera fecha disponible

---

## Fase 6 — Availability Engine

Debe responder:

`¿cuándo puedo entregar X unidades de este ramo?`

Considerar:

- stock físico
- stock planificable
- receta
- producción comprometida
- minutos disponibles
- límite diario por producto
- cutoff
- calendario
- pedidos existentes
- reservas temporales

Regla:

`fecha disponible = primera fecha realmente factible`

---

## Fase 7 — Reglas Denise

Configurables desde Admin:

- límite inicial: 3 unidades/producto/día
- cutoff normal: 14:00
- cutoff extendido: 18:00
- capacidad base: 180 min/día
- tiempo de compra estimado: 90 min
- domingos no productivos por defecto
- excepciones de calendario
- minutos por producto
- horizonte de disponibilidad

Nada de esto debe quedar hardcodeado en React.

---

## Fase 8 — Merma

Registrar:

- material
- cantidad
- fecha
- motivo
- costo
- lote/proveedor cuando exista
- observaciones

Reportes:

- merma por flor
- merma por proveedor
- costo de merma
- evolución temporal

---

## Fase 9 — Compras automáticas

Calcular:

`necesidad de pedidos - stock útil - compras planificadas`

Generar:

- lista de compra por fecha
- cantidades
- proveedor
- estado pendiente/comprado/recibido

---

## Fase 10 — Admin Denise

Sección:

`Neni Producción`

Pantallas:

- Hoy
- Calendario
- Inventario
- Recetas
- Capacidad
- Compras
- Merma
- Configuración

Dashboard:

- pedidos
- ramos
- minutos comprometidos
- minutos restantes
- faltantes
- compras necesarias

---

## Fase 11 — Reservas y concurrencia

Antes de pago:

1. revalidar disponibilidad
2. reservar materiales
3. reservar minutos
4. reservar cupo diario
5. establecer expiración

Si expira:

- liberar inventario
- liberar capacidad
- liberar cupo

Redis/locking evitará overselling concurrente.

---

## Fase 12 — Fulfillment

- retiro
- despacho
- zonas
- tarifas
- horario
- fecha prometida
- estados de preparación y entrega

---

## Fase 13 — Webpay

Implementar Payment Provider Medusa.

Flujo:

Cart
→ validar
→ reservar producción
→ Payment Collection
→ Webpay
→ redirect
→ commit servidor
→ verificar monto/estado/token
→ Order

Debe ser idempotente.

---

## Fase 14 — Cancelaciones y refunds

Cancelar debe reconciliar:

- pedido
- inventario
- producción
- cupo
- compras
- Webpay

---

## Fase 15 — Notificaciones

- pedido recibido
- pago aprobado
- en preparación
- listo
- despachado
- entregado
- cancelado
- reembolsado

---

## Fase 16 — Documentación tributaria

Definir modelo SII:

- boleta electrónica
- tratamiento de pago electrónico
- DTE
- integración correspondiente

---

## Fase 17 — Media

Migrar fotografías desde `public/` hacia almacenamiento administrable:

- S3 o Cloudflare R2
- upload desde Admin
- CDN

---

## Fase 18 — Seguridad / producción

- secrets externos
- Redis Event Bus
- Redis Locking
- Redis Workflow Engine
- almacenamiento S3/R2
- rate limiting
- Cloudflare
- Turnstile
- HTTPS
- backups PostgreSQL
- observabilidad
- logs
- alertas
- auditoría
- dependency scanning

---

## Fase 19 — Funciones comerciales posteriores

- promociones
- cupones
- favoritos
- clientes
- historial de pedidos
- newsletter
- reviews
- back-in-stock
- analytics
- SEO producto
- sitemap
- OpenGraph

---

## Regla de arquitectura

Nunca cobrar un pedido hasta poder garantizar:

`precio + materiales + capacidad + cupo + fecha`

---

## Mejoras aplicadas en v3.1 (Higiene técnica y preparación productiva Chile)

- [x] `turbo.json` añadido en la raíz para habilitar pipelines `turbo` v2 (`start`, `lint`, `test`, `backend:dev`, `storefront:dev`).
- [x] Índice de búsqueda Medusa (`apps/backend/src/search/helpers/pricing.ts`) actualizado a moneda `clp` en lugar de `eur`/`usd`.
- [x] `seed-catalogo-neni.ts` resiliente en contenedores Docker de producción donde no existe `../storefront`.
- [x] `medusa-config.ts` preparado para producción: validación estricta de secretos en `medusa start` productivo y activación opcional de módulos Redis (`caching`, `event-bus-redis`, `workflow-engine-redis`, `locking-redis`) vía `NENI_ENABLE_REDIS_MODULES=true`.
- [x] Eliminadas rutas plantilla abiertas (`/store/custom` y `/admin/custom`), añadidas cabeceras HTTP de seguridad y rate limiting por IP en `POST /store/neni/checkout`.
- [x] Validación de checkout endurecida: bloqueo de carritos ya completados (`completed_at`), descarte de dirección residual en `pickup`, normalización de opcionales vacíos y preservación de `cart.metadata`.
- [x] Storefront optimizado: eliminado loop potencial `onerror` en logo de footer, enlazados `favicon.svg` y `favicon.ico`, estilos `v3-refinements.css` en `/checkout`, caché en memoria de región Chile, timeout de red de 12 s y limpieza automática en cliente de carritos completados.
- [x] Infraestructura productiva añadida en `infra/prod/` (`Dockerfile.backend`, `compose.prod.yaml`, `Caddyfile`, `.env.example`), script de hardening/backups `scripts/neni-prod-harden-ubuntu.sh` y guía `docs/PRODUCTION_CHILE_GUIDE.md`.
