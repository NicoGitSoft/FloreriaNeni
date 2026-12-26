# Florería Neni · Atención y reseñas

## Probar en la tienda

En **Colección** se puede buscar por nombre, flor o descripción sin distinguir tildes. Ordenar conserva los destacados originales y deja al final los ramos sin precio. El botón de WhatsApp del detalle incluye el nombre del ramo.

**Contacto** abre la aplicación elegida con un borrador. Solo el cliente puede enviarlo. La dirección usada para colaboraciones y solicitudes es `florerianeni@gmail.com`, interpretada del dictado. Confirmar el buzón antes del lanzamiento. La tienda enlaza a [@florerianeni](https://www.instagram.com/florerianeni/) y [WhatsApp del taller](https://wa.me/56922381905).

La persona puede continuar como invitada. **Guardar datos** guarda en el carrito la dirección, fecha y dedicatoria opcional de hasta 400 caracteres. La sugerencia de condolencias se puede editar. Esta operación no crea una cuenta ni un pedido, no reserva inventario y no cobra. Siguen activos los bloqueos de cierre de carrito y cobro.

El sello es [un SVG autónomo](../apps/storefront/public/images/Logos/Floreria-Neni.svg). La N tiene un trazo continuo de pincel verde. La i conserva su punto y su trazo final sube hasta un ranúnculo inclinado. «Florería» sigue el arco del sello con contornos de [Allura, SIL OFL](https://github.com/google/fonts/tree/main/ofl/allura). La cabecera conserva el logo original. El icono de las pestañas lleva el ranúnculo del sello sobre un disco verde bosque.

## Configurar integraciones opcionales

Solo el backend usa estas variables de [ejemplo](../apps/backend/.env.example). Los valores de laboratorio mantienen las llamadas externas desactivadas. No guardar credenciales en Git, ni pasarlas al cliente como variables públicas.

- **Instagram** requiere un token de Instagram Login para la cuenta profesional `@florerianeni` con lectura de medios (`instagram_business_basic`) en `NENI_INSTAGRAM_ACCESS_TOKEN`. El backend pide al Graph de Instagram los medios recientes, conserva únicamente enlaces y miniaturas del perfil y guarda el resultado 15 minutos en memoria por proceso. Si faltan cuatro imágenes utilizables o no carga el CDN, la sección «Del taller» conserva las fotos locales y el acceso al perfil. Al recibir imágenes válidas, cambia a «En Instagram». Revisar permisos y renovar el token antes del vencimiento.
- **Correo** requiere remitente verificado en Resend, `NENI_EMAIL_FROM`, `NENI_RESEND_API_KEY`, origen HTTPS de la tienda en `NENI_STOREFRONT_ORIGIN` y una clave aleatoria independiente de al menos 32 caracteres en `NENI_REVIEW_SIGNING_KEY`. Activar `NENI_ORDER_EMAILS=true` solo tras configurar todo en un entorno autorizado. Reiniciar los procesos Medusa que reciben solicitudes y procesan eventos. Rotar la firma invalida invitaciones anteriores. No se envían correos retroactivos.
- El evento `order.placed` confirma la recepción del pedido con cantidades, importes, despacho, descuentos, impuestos, total y entrega cuando corresponda. Esta confirmación no acredita un pago ni sustituye la boleta.
- El evento `order.completed` requiere que el pedido figure completado. Marcarlo así tras la entrega o retiro. Cada ramo distinto recibe un enlace dentro del mismo correo. Se reutiliza la invitación por pedido y producto en reintentos. La clave de idempotencia del correo es por evento y pedido. El enlace dura 30 días y se consume en un único cambio en PostgreSQL. Evitar reenviarlo o registrarlo en soportes de atención. Medusa y el proveedor gestionan datos de notificación, por lo que se debe restringir el acceso a sus registros.

## Moderar sin modificar el comentario

1. Entrar en Medusa Admin con una cuenta de administración y abrir **Reseñas** (`/app/resenas`).
2. En **Pendientes**, revisar la puntuación, el producto y el texto. Comprobar que no incluya datos de terceros. Aplicar criterios consistentes a opiniones favorables y críticas.
3. Seleccionar **Publicar** u **Ocultar**. Las pestañas permiten revertir la visibilidad. La tienda consulta las puntuaciones al cargar y muestra hasta diez comentarios por producto al desplegar el detalle. Volver a cargar la tienda tras moderar.
4. Solo las respuestas publicadas del canal correspondiente cuentan para la media. Sin publicaciones no se muestran estrellas. Se omiten los datos de pedido, cliente e invitación en la respuesta pública.

## Reproducir en laboratorio

Usar pnpm con el lockfile y una base de desarrollo aislada. El módulo incluye una migración ya generada. Aplicarla antes de iniciar Medusa en un laboratorio anterior.

```sh
pnpm --filter @dtc/backend exec medusa db:migrate
pnpm --filter @dtc/backend exec medusa exec ./src/scripts/verify-neni-reviews.ts
pnpm --filter @dtc/backend exec tsc --noEmit
pnpm --filter @dtc/backend lint
pnpm neni:check
# Con el backend local iniciado y la clave pública de prueba configurada
pnpm neni:test:store
```

La prueba de PostgreSQL crea dos invitaciones efímeras en un canal ficticio y las retira al terminar. Ejercita los controladores reales directamente, incluidos dos intentos simultáneos y la publicación y ocultación. El test HTTP guarda un carrito de laboratorio. El transporte de correo y Graph se simulan en pruebas unitarias. Queda validar el acceso con la cuenta real de Meta, la bandeja de correo de prueba y Safari en dispositivo físico.

## Referencias de diseño e integración

- [Shopify, cuentas de clientes](https://help.shopify.com/en/manual/checkout-settings/customer-accounts), [orden de las colecciones](https://help.shopify.com/en/manual/products/collections/collection-layout) y [notificaciones](https://help.shopify.com/en/manual/fulfillment/setup/notifications/customer-notifications). Neni conserva la compra como invitado y separa el carrito de los avisos de pedido.
- [Jumpseller, reseñas de productos](https://jumpseller.cl/support/product-reviews/) y [Medusa, módulo de reseñas](https://docs.medusajs.com/resources/how-to-tutorials/tutorials/product-reviews). Se adoptaron evaluación por producto y moderación previa, con invitación por pedido completado.
- [Eventos de Medusa](https://docs.medusajs.com/resources/references/events), [servicio de notificaciones](https://docs.medusajs.com/resources/references/notification-service) e [Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/).
