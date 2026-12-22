# Estado del ecosistema e-commerce y recomendaciones para Neni

**Revisión del 22 de diciembre de 2026 · Rama v3.1 · Medusa 2.21.2, Astro 7, React 19, TypeScript, PostgreSQL y Redis opcional.**

## Resumen ejecutivo

La tienda tiene una base moderna y razonable para un taller con 17 diseños. El costo de operar bien no depende de instalar muchos plugins. Depende de completar cinco procesos propios del negocio: disponibilidad por fecha, inventario de materiales y merma, pagos, despacho y avisos al cliente. Los conectores externos deben ayudar a esos procesos sin decidirlos.

**Recomendación inmediata**

1. Auditar la feature flag Index de Medusa 2.21.2 y aplicar la corrección indicada por el upstream antes de producción si corresponde.
2. Completar un proveedor Medusa de Webpay Plus usando el SDK oficial de Transbank que ya está en el repositorio. Persistir cada intento de pago y resolver estados ambiguos antes de confirmar la orden.
3. Pasar el plan de taller de simulación a datos durables y reservar cupos y materiales con workflows y transacciones de Medusa/PostgreSQL.
4. Resolver con el contador y el operador cómo emitir/entregar la boleta; separar el estado tributario del pago. Conectar confirmaciones transaccionales por correo y, si Neni desea atención integrada, WhatsApp Cloud API.
5. Medir el embudo de compra con eventos mínimos y consentimiento claro. Evaluar Umami para analítica de navegación y usar el módulo Analytics de Medusa cuando haya eventos de pedidos reales.

No recomiendo agregar ahora CMS, CRM, motor de búsqueda separado, automatizador de flujos ni un plugin de redes sociales. Su costo operativo es mayor que su beneficio en el estado actual. Las prioridades pueden cambiar al crecer el catálogo, aumentar el volumen de consultas o contratar más personas.

## Estado observado en el repositorio

| Área | Base presente | Brecha que importa |
|---|---|---|
| Catálogo y precio | 17 handles, CLP, precios calculados por Medusa, canal de tienda y seeds. | Las variantes usan `manage_inventory: false`. El seed no define recetas comerciales verificadas. |
| Carrito y checkout | Carrito Medusa, almacenamiento local del ID, formulario de entrega/retiro y validación del servidor. | El formulario guarda datos en el carrito. No crea una orden ni toma fecha como compromiso de producción. |
| Pago | SDK oficial `transbank-sdk` y comprobación de inicio de transacción en Integración. | Aún no existe proveedor Payment de Medusa, orden y token durables, commit/conciliación, reversas, devoluciones ni pruebas de punta a punta autorizadas. La finalización de carrito está bloqueada. |
| Producción | Función de simulación para minutos, merma, compras y packing, visible desde Admin. | La simulación recibe JSON, no usa pedidos reales, no escribe inventario y no reserva capacidad ni materiales. |
| Inventario | Módulo nativo Medusa, ubicación Taller Neni, fixture de demostración y helper de BOM. | La receta DEMO es una muestra independiente. No usar sus cantidades para vender los ramos publicados. |
| Entrega | Set manual y opción de desarrollo de despacho con costo cero. | No hay zonas, tarifas, distancias ni tiempos de entrega validados. No exponer el costo de desarrollo como tarifa comercial. |
| Búsqueda | Índice de producto y endpoints de Medusa. | El catálogo pequeño no justifica administrar otro motor. |
| Correo y mensajería | No hay proveedores ni eventos de notificación configurados. | No hay confirmación fiable de orden/pago ni seguimiento de estado. |
| Redes y analítica | No existe sincronización Meta ni analítica de conversión. | Falta atribución de campañas y medición de dónde se interrumpe el checkout. |
| Operación | Compose para PostgreSQL/Redis, Caddy, workflows Redis opcionales y Admin Medusa. | Redis en memoria en desarrollo no demuestra durabilidad. No hay restauración ensayada de respaldos externos ni alarmas operativas verificadas. |

La separación de módulos de Medusa y la interfaz estática son adecuadas. La frontera debe mantenerse: Astro presenta; Medusa calcula precios y coordina pedidos; PostgreSQL guarda estados de negocio. Un evento o automatizador nunca debe ser la única evidencia de pago, reserva o inventario.

## Criterio usado para seleccionar software

La etiqueta **recomendado** identifica piezas oficiales de Medusa o SDK del proveedor, con documentación vigente y encaje directo. **Evaluable** identifica software activo y abierto cuya compatibilidad, edición o necesidad exige una prueba concreta. **No adoptar ahora** significa que el problema todavía no existe o que el costo de instalación supera el beneficio. La investigación cubre el directorio oficial de Medusa, paquetes con una ruta real para Medusa 2 y herramientas transversales de e-commerce; no hay un registro completo de todos los repositorios comunitarios y enumerarlos sin validar no sería una evaluación de estabilidad.

Revisé compatibilidad explícita con Medusa 2.21, documentación y changelogs primarios, licencia publicada, arquitectura y ajuste con el volumen del taller. Las estrellas de GitHub y la palabra «plugin» no certifican mantenimiento, seguridad, pagos aprobados ni soporte en Chile.

## Integraciones candidatas

| Candidato | Madurez y licencia | Ajuste a Neni | Recomendación |
|---|---|---|---|
| Medusa Inventory, Reservations y Workflows | Módulos centrales, documentados y mantenidos junto con la plataforma. | Alto. Reservas, ubicaciones y kits representan stock, pero una floristería también necesita recetas, sustituciones, merma y capacidad por día. | **Usar como base**. Añadir el módulo propio de producción y sus workflows. Confirmar compatibilidad de Inventory Kits y consumo para las recetas. |
| SDK Node.js de Transbank | Proyecto del proveedor, licencia BSD-3-Clause. Ya está fijado como dependencia de desarrollo en el monorepo y el entorno de integración devolvió estado INITIALIZED. | Muy alto para el comercio chileno. | **Completar el proveedor Medusa propio**. Mover el SDK al paquete backend antes de usarlo allí. El SDK no reemplaza idempotencia, conciliación ni manejo seguro del callback. |
| Payment Provider Stripe de Medusa | Integración oficial incluida en la familia Medusa. La documentación explica Payment Sessions y webhooks. | Medio/bajo para el primer lanzamiento en Chile si la forma de pago acordada es Webpay. | **Mantener como alternativa** para expansión. No agregar un segundo adquirente hasta que haya necesidad comercial y operativa. |
| Plugins comunitarios Mercado Pago para Medusa | `@nicogorga/medusa-payment-mercadopago` documenta Medusa >=2.21.0 y una implementación activa; su README y endpoints de prueba se centran explícitamente en Uruguay, y no se encontró evidencia de certificación Chile. | Posible método adicional, pero no resuelve inventario ni es sustituto directo de Webpay. | **Evaluable solo si Neni solicita Mercado Pago**. Verificar país/cuenta Chile, captura, estados, webhooks firmados, reembolsos y checkout antes de instalar. No desplegar basándose solo en que declara compatibilidad Medusa 2.21. |
| Fulfillment de Zipnova para Medusa | `@ia-erp/medusa-fulfillment-zipnova` tiene licencia MIT, soporte declarado CL y cotización/envío/tracking. La versión observada es 0.1.1, con pocas versiones y sin dependientes publicados. | Podría servir para cotizar un courier; Neni primero necesita definir comunas, retiro y ventanas de entrega. | **Lista de observación, no producción todavía**. Exigir sandbox real, tarifas y cobertura Santiago, tracking, cancelaciones, idempotencia, SLA y soporte antes de usarlo en checkout. El código es abierto; la API y el servicio del transportista no lo son. |
| Medusa `file-s3` oficial + Cloudflare R2/S3 | Proveedor oficial de almacenamiento de archivos para S3 y compatibles. El código proveedor está mantenido en el ecosistema Medusa. | Alto cuando se quiera editar medios desde Admin, reemplazar imágenes o servir catálogo creciente. | **Adoptar cuando se mueva el media**. Guardar en secreto las claves de escritura, servir con dominio/CDN y mantener respaldo/versionado. No agregar el plugin R2 comunitario si el oficial satisface el caso. |
| `@rokmohar/medusa-plugin-meilisearch` | Integración del ecosistema Medusa con tabla de compatibilidad específica por minor. La página documenta plugin 2.3.0 para Medusa 2.21.1+, y Meilisearch 1.20+. | Bajo con 17 productos; Medusa ya indexa búsqueda. Añade un servicio y mantenimiento de índice. | **No desplegar ahora**. Revaluar con categorías, sinónimos, filtros o latencia que el buscador actual no resuelva. Revisar la licencia vigente de la edición de Meilisearch, que documenta BSL/comercial para determinadas partes, antes de producción. |
| Medusa Analytics + PostHog | Módulo Analytics oficial de Medusa; PostHog figura como provider de producción. PostHog tiene componentes abiertos y comerciales, requiere revisar licencia/telemetría/consentimiento de la edición elegida. | Medio cuando se necesita atribución de producto y eventos de negocio. | **Evaluable, fase posterior**. Enviar eventos mínimos desde workflows del backend después de eventos reales. Evitar enviar email, teléfono, dirección o contenido de notas. |
| Umami | Aplicación de analítica con licencia MIT, autoalojable en PostgreSQL y orientada a analítica sin cookies. | Alto para sesiones, campañas UTM y conversión de la storefront estática, sin guardar tarjetas ni información del pedido. | **Buena primera opción de analítica web** si Neni quiere autoalojar. Mantener el script fuera del checkout hasta decidir consentimiento, métricas y política de privacidad. No sustituye una conciliación de órdenes. |
| Resend en Medusa | La documentación oficial de Medusa enseña a implementar un Notification Module Provider. Resend es un servicio alojado; la integración de ejemplo no equivale a un plugin oficial empaquetado. | Alto para recibos, estados y mensajes operativos. | **Implementar un provider desacoplado**, con plantillas, registro de envío e idempotencia. Resend es una opción de transporte, no open source. Si la prioridad es no depender del proveedor, usar SMTP mediante un adaptador mantenido y probado. |
| WhatsApp Cloud API | API oficial administrada por Meta con templates, permisos, webhooks y política de mensajería. La API y el servicio no son open source. | Alto para avisos de preparación, retiro y entrega con opt-in. | **Integrar oficialmente en fase 2** como Notification Provider. Guardar secretos en backend, verificar firmas del webhook, registrar opt-in y estado de envío, limitar reintentos y diseñar fallback de correo. Las plantillas y condiciones de conversación de Meta cambian, verificar en cada release. |
| `@perseidesjs/notification-nodemailer` | Provider SMTP de comunidad para Medusa v2, licencia MIT, versión publicada 3.2.0 y presencia en el directorio Medusa. Su número de dependientes publicados es bajo/no visible. | Medio/alto si Neni ya tiene SMTP confiable o quiere evitar un proveedor de correo específico. | **Probar en integración** solo después de configurar las plantillas de orden. Verificar compatibilidad exacta con 2.21.2, TLS, entregabilidad, timeout y retries. El plugin open source no resuelve reputación de dominio ni monitoreo del servidor SMTP. Alternativa: provider pequeño implementado con la guía oficial. |
| Instagram/Facebook Graph API | APIs oficiales, no open source. El directorio Medusa lista `@wanderwares/medusa-meta-commerce`, pero aparece como `0.1.0-beta.1`; npm marca la licencia UNLICENSED y no muestra dependientes. Medusa también documenta un feed de catálogo propio. | Medio. Ayudan a publicación y consultas comerciales; la compra debe continuar en el checkout Neni. | **Vincular primero por URL/UTM**. Para catálogo, preferir el feed de Medusa y probarlo con Commerce Manager. No instalar Meta Commerce mientras no publique licencia, versión estable y pruebas. Si hace falta contestar DMs desde Admin, diseñar un provider con OAuth, permisos mínimos, tokens secretos, revisión Meta y webhooks firmados. No automatizar con scraping ni sesión del navegador. |
| Boleta electrónica chilena / DTE | No se encontró un provider Medusa mantenido y certificado como opción directa. SII permite su sistema, software de mercado o desarrollo propio; el modelo tributario y los medios de pago determinan si el voucher sirve como boleta. Existen proyectos abiertos como LibreDTE (AGPL) y AppDTE, que implican servicio, certificados y proceso de certificación. | Muy alto: es parte del cierre correcto de cada venta. | **Resolver antes del lanzamiento con contador y proveedor de pago**. Definir un sistema único, cómo se emite para Webpay/transferencia/retiro, y quién envía/rectifica documentos. No conectar una biblioteca comunitaria al backend de pedidos sin validar certificación, folios, firma, continuidad y reintentos. |
| Chatwoot | Aplicación de soporte open source MIT con despliegue propio. Añade una aplicación Rails, DB, Redis y operaciones separadas. | Medio solo si hay volumen de DMs y varios agentes. | **Evaluar por separado**, no incrustarlo en Medusa. Confirmar qué canal Meta permite conectar y cómo se sincroniza consentimiento/identidad. Para una sola persona, Meta Business Suite + enlaces WhatsApp evita sobrecarga. |
| Loyalty Plugin de Medusa | Módulo/plugin oficial MIT, compatible desde v2.14+, incluye gift cards, productos de gift card y store credit. No aporta puntos o niveles listos por sí mismo. | Medio. Los gift cards encajan con cumpleaños, aniversarios y regalos florales; no resuelven la operación de ramos. | **Evaluar después de pagos y boletas**. Puede ser una mejora comercial de baja complejidad comparada con un programa de puntos propio, pero no conviene vender saldos hasta probar reglas de vencimiento, devoluciones y registro contable. |
| Activepieces Community | MIT en la edición comunitaria; funciones empresariales están bajo licencia comercial. | Medio para automatizaciones no críticas, por ejemplo copiar reportes a una hoja. | **Solo puente temporal y no crítico** tras tener APIs/eventos idempotentes. Mantener producción de pedidos/pagos dentro de workflows de Medusa. |
| n8n | Código disponible con Sustainable Use License/fair-code y excepciones empresariales; su propia documentación dice que no se denomina open source OSI. | Técnicamente integrable, pero el requisito de open source estricto y la licencia lo hacen menos conveniente. | **No catalogarlo como OSS**. Si se evalúa, revisar licenciamiento por uso y la separación de componentes empresariales. |
| CMS separado (Strapi/Directus/Payload) | Productos distintos, con sus propias licencias, versiones y bases; no aportan un plugin de e-commerce estable por el mero hecho de ser open source. | Bajo mientras la tienda tenga páginas pequeñas y productos gestionables en Medusa. | **No añadir ahora**. Usar Medusa para datos comerciales. Evaluar CMS si marketing necesita páginas editoriales y vista previa independientes. |

### Notas de lectura de las licencias

- Open source describe la licencia del código, no el coste de alojamiento, la disponibilidad regional de una función ni la estabilidad de una integración.
- La licencia del plugin, la del servidor y la de dependencias pueden diferir. Verifica tags exactos, no solo la página principal del repo.
- Meta, Transbank, Resend y otros servicios con APIs públicas no se vuelven open source porque su SDK lo sea.
- El SDK de Transbank es BSD-3-Clause, pero el merchant, credenciales, transacciones, operación y relación contractual siguen con Transbank.
- La licencia AGPL de LibreDTE tiene implicaciones para software modificado/derivado; la arquitectura por servicio aparte también requiere revisar los términos del proyecto y contar con quien opere certificados, folios, respaldo y certificación SII. No es un plugin Medusa de instalación directa.

### Atención de seguridad de Medusa

El repositorio fija Medusa 2.21.2. A fecha de esta revisión Medusa publicó versiones posteriores hasta 2.25.0; sus notas de v2.22.7 incluyen una corrección de seguridad para consultas con `?` cuando está habilitada la feature flag del Index Module y enumeran el rango 2.21.2–2.22.4 entre los paquetes que requieren parche. Esto **no demuestra que Neni esté expuesto**: hay que comprobar la configuración de esa feature flag. Antes de producción, revisar el advisory/notas, confirmar si el módulo está habilitado y subir en una rama de compatibilidad a una versión corregida, verificando lockfile, migraciones, storefront y plugins. No forzar una actualización mayor sin pasar esas comprobaciones.

## Redes sociales: integración proporcionada

### Instagram y Facebook

**Etapa 1, costo bajo**

- Añadir enlaces sociales desde portada/contacto.
- Usar URL del producto `/?producto=<handle>` en bio, QR y respuestas rápidas.
- Añadir parámetros UTM legibles como `utm_source=instagram`, `utm_medium=organic` y `utm_campaign=temporada`. No incluir datos personales en la URL.
- Afinar Open Graph por producto si se automatiza generación estática. Los handles existentes no cambian.

**Etapa 2, solo con un caso operativo**

La API oficial para Instagram se dirige a cuentas profesionales y exige permisos según publicar contenido, administrar comentarios o mensajes. Desde 2024 se documentó el modo Instagram Login, con permisos `instagram_business_*`. Se requiere aplicación Meta, OAuth, revisión de permisos según modo de uso, rotación/revocación de tokens, endpoint de webhook accesible públicamente, verificación de firma y control de duplicados. Medir límites de llamadas. Una automatización de publicación no sincroniza en forma segura pedidos, stock y catálogo por sí sola.

No poner tokens Meta en `PUBLIC_*` de Astro. No publicar un producto si está agotado o su disponibilidad de fecha no ha sido confirmada. No depender de Instagram Shopping como el checkout del negocio, de enlaces ocultos o de scraping.

### WhatsApp

Iniciar con un enlace de contacto o mensaje prellenado, sin afirmar que una orden fue aceptada. Cuando exista una orden pagada, considerar WhatsApp Cloud API para confirmación y cambios de estado. Usar plantillas aprobadas cuando correspondan, webhook de estados, autorización/opt-in verificable, y cola con reintentos e idempotencia. Los mensajes no pueden reemplazar el estado autoritativo del pedido en Medusa.

### Boleta electrónica y cierre de la venta en Chile

Esta decisión tiene prioridad de lanzamiento. Según la guía vigente del SII, los pagos electrónicos pueden quedar documentados con el voucher cuando se usa el modelo de emisión y un operador habilitado; para pagos en efectivo y transferencias se exige boleta electrónica. El contribuyente elige un sistema de emisión, y el software propio/de mercado tiene que enviar los documentos al SII. Por eso, la orden necesita guardar referencia, total, medio de pago y folio/estado tributario separados del estado de Webpay. Webpay autorizado no significa automáticamente que el documento tributario se haya emitido o entregado.

Si se estudia software abierto: LibreDTE Core es AGPL y ofrece API/servicio además de bibliotecas; AppDTE se presenta como API Java open source, pero su licencia exacta no quedó verificada en esta revisión. Ambos son sistemas externos, no plugins Medusa. Evaluarlos requiere revisar licencia, certificación del contribuyente, firma y custodia de certificado, folios CAF, contingencia, notas de crédito y soporte. La opción más sencilla al inicio puede ser el sistema elegido por el contador, siempre que se concilie sin duplicar ventas ni folios.

## Arquitectura recomendada

```mermaid
flowchart LR
  Cliente --> Storefront
  Storefront --> Medusa
  Medusa --> PostgreSQL
  Medusa --> Reserva
  Medusa --> Webpay
  Medusa --> Cola
  Cola --> Correo
  Cola --> WhatsApp
  Cola --> Analítica
```

La autorización de Webpay y la reserva del pedido forman parte del flujo crítico de comercio. Correo, WhatsApp y analítica son efectos secundarios reintentables. Si un servicio de avisos se cae, no se debe revertir un pedido pagado, perder una reserva ni bloquear al cliente. Cada evento necesita una clave idempotente y una referencia a la orden. En producción, Redis durable para eventos/workflow y copias PostgreSQL verificadas.

### Módulos de dominio propuestos

1. **Production** — calendario de trabajo y cierres, minutos, corte horario Santiago, reglas sábado/domingo, disponibilidad y primera fecha factible.
2. **BOM/Materials** — receta por variante, unidad, sustituciones autorizadas, lotes, merma prevista/observada y costo.
3. **Reservation orchestration** — agrupar requerimientos por material, reservar con concurrencia, liberar al vencer/cancelar y proteger doble callback de Webpay.
4. **Fulfillment** — retiro/despacho, comuna, tarifa, ventanas, packing list, estados y confirmación de entrega.
5. **Notifications** — correo y opcionalmente WhatsApp; plantilla por estado y registro de envíos.
6. **Integration adapters** — Webpay, Meta y analytics implementan interfaces Medusa sin convertirse en fuente de verdad comercial.

Medusa recomienda Modules para dominios/integraciones, workflows para acciones relacionadas y plugins si se pretende empaquetar reutilización entre proyectos. Neni necesita módulos internos primero. No es necesario extraer plugins npm para un único storefront.

## Hoja de ruta por retorno y riesgo

| Orden | Entrega | Condición de salida |
|---|---|---|
| P0 | Webpay en Payment Module Provider Medusa | Monto calculado por backend; intento persistido; el retorno verifica token, orden, sesión, monto, moneda y estado. Callback repetido crea una sola orden. Casos de abandono, timeout, autorización y reversa probados con tarjetas de integración. |
| P0 | Inventario, receta y reserva por jornada | Recetas validadas por Denise; unidades y sustitución explícitas. Prueba concurrente impide vender la última flor/minuto dos veces. Cancelación y timeout liberan exactamente una reserva. |
| P0 | Despacho y capacidad real | Tarifas por comuna y ventanas validadas. Pedido futuro no se presenta como confirmado sin cupo. Se prueba el corte 14:00, domingo y siguiente fecha libre. |
| P0 | Emisión tributaria | Con el contador, definir modelo SII, documento para Webpay, transferencia y cualquier cobro alternativo; decidir emisión integrada o flujo manual controlado; validar entrega digital, folios, anulaciones y conciliación. |
| P1 | Estados de orden y panel de preparación | Estados: recibido, confirmado, comprando, preparando, empaquetado, listo, despachado/retirado, entregado, cancelado y reembolsado. Auditoría de quién y cuándo. Checklist duradero, no solo casillas del navegador. |
| P1 | Correo transaccional | Confirmación después de autorización verificable, mensaje de incidencia, cambios de estado. Reintentos y fallos visibles en Admin. |
| P1 | Observabilidad y recuperación | Logs estructurados sin token/dirección, IDs de correlación, healthchecks, alarmas, backups externos y ejercicio de restauración. Alertas ante callbacks sin conciliar, cola detenida o stock negativo. |
| P2 | Instagram/Meta y WhatsApp | Primero links UTM. Integrar APIs solo con permisos y operación aprobados. Los eventos sociales no editan precios ni disponibilidad. |
| P2 | Analítica de embudo | Medir vista de producto, agregar carrito, inicio checkout y compra confirmada. Reporte con campaña sin PII y reglas de privacidad revisadas. |
| P3 | S3/R2, búsqueda y CMS | Habilitar cuando los activos y equipo editorial necesiten gestión desde Admin, o cuando la búsqueda actual evidencie límites. Medir antes de sumar servicio. |

## Criterios de aceptación de un plugin nuevo

- Soporta la versión exacta del framework y runtime fijados en el lockfile. No se asume compatibilidad por usar el nombre «Medusa 2».
- Tag/release publicado, changelog, licencia inequívoca, repositorio mantenido y canal para vulnerabilidades.
- API del provider documentada. Webhooks autentican firmas, toleran duplicados y ofrecen manejo de estados fallidos.
- Ningún secret entra a browser, archivos públicos, logs o fixtures. Validación desde base vacía y migración de esquema reversible.
- Test unitario, integración con sandbox real, build de producción y prueba de rollback antes de activar en checkout.
- Tiempo de operación, backup, rotación de secretos, rate limits y recuperación están asumidos por el equipo.
- Hay un plan de salida que permite volver al flujo manual y reconciliar datos externos.

## Fuentes oficiales y primarias

- [Medusa: arquitectura](https://docs.medusajs.com/learn/introduction/architecture)
- [Medusa: Modules y Plugins](https://docs.medusajs.com/learn/fundamentals/plugins)
- [Medusa: Inventory Module](https://docs.medusajs.com/resources/commerce-modules/inventory)
- [Medusa: lifecycle de reservas](https://docs.medusajs.com/resources/commerce-modules/inventory/reservations-lifecycle)
- [Medusa: recomendaciones de sincronización externa](https://docs.medusajs.com/learn/best-practices/third-party-sync)
- [Medusa: Event Module Redis](https://docs.medusajs.com/resources/infrastructure-modules/event/redis)
- [Medusa: S3/R2 File Provider](https://docs.medusajs.com/resources/infrastructure-modules/file/s3)
- [Medusa: Analytics Module](https://docs.medusajs.com/resources/infrastructure-modules/analytics)
- [Meilisearch: integración y matriz de Medusa](https://medusajs.com/integrations/@rokmoharmedusa-plugin-meilisearch/)
- [Medusa: feed de productos para Meta y Google](https://docs.medusajs.com/resources/how-to-tutorials/tutorials/product-feed)
- [Medusa: integraciones oficiales y comunitarias](https://medusajs.com/integrations)
- [Medusa: notas de seguridad/actualización de releases](https://github.com/medusajs/medusa/releases)
- [SII: validez del voucher y modelos de emisión](https://www.sii.cl/destacados/boleta_electronica_voucher/)
- [SII: qué documento emitir según medio de pago](https://www.sii.cl/preguntas_frecuentes/bol_electr_vtas_serv/001_380_7859.htm)
- [LibreDTE Core: licencia e interfaces](https://core.libredte.cl/blog/2026-09-18-bienvenido-al-blog-de-libredte-core)
- [AppDTE Community](https://www.appdte.cl/)
- [Zipnova fulfillment para Medusa](https://www.npmjs.com/package/@ia-erp/medusa-fulfillment-zipnova)
- [Meta Commerce para Medusa](https://medusajs.com/integrations/@wanderwaresmedusa-meta-commerce)
- [Mercado Pago provider comunitario para Medusa](https://github.com/NicolasGorga/medusa-payment-mercadopago)
- [Nodemailer provider comunitario para Medusa](https://medusajs.com/integrations/perseidesjs-nodemailer)
- [Loyalty Module oficial de Medusa](https://docs.medusajs.com/resources/commerce-modules/loyalty)
- [Transbank: repositorio oficial Node SDK y BSD-3-Clause](https://github.com/TransbankDevelopers/transbank-sdk-nodejs)
- [Transbank: Webpay Plus crear transacción y redirigir](https://proyecto-ejemplo-node.transbankdevelopers.cl/webpay-plus)
- [Transbank: status, autorización y refund](https://proyecto-ejemplo-node.transbankdevelopers.cl/api-reference/webpay-plus)
- [Meta: cambios en Instagram Login y permisos](https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/)
- [Meta: ventana de mensajes y API Instagram](https://developers.facebook.com/docs/messenger-platform/send-messages/)
- [Meta: WhatsApp Cloud API](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/)
- [Umami: repo, analítica y licencia MIT](https://github.com/umami-software/umami)
- [Activepieces: licencia comunitaria MIT y componentes enterprise](https://github.com/activepieces/activepieces/blob/main/docs/about/license.mdx)
- [n8n: aclaración oficial de fair-code y OSI](https://docs.n8n.io/sustainable-use-license/)
- [Chatwoot: repo y licencia MIT](https://github.com/chatwoot/chatwoot)

## Conclusión

El proyecto no necesita convertirse en un marketplace de plugins. Necesita cerrar la ruta fiable de **capacidad y materiales → reserva → pago → orden → documento tributario → preparación/packing → retiro o entrega → aviso → conciliación**. Medusa y módulos propios pueden cubrir la parte comercial. Los SDK oficiales conectan pasarelas. Meta y herramientas de analítica complementan la adquisición y comunicación, en segundo plano. Eso mantiene el sistema comprensible para Denise y manejable para el equipo.
