# Auditoría de Florería Neni · v3.1

Revisión del 22 de diciembre de 2026 sobre la base `6705416`. Se contrastaron las reglas de producción, el código, el catálogo, la configuración, las dependencias y los flujos locales. El repositorio permite ensayar una compra hasta guardar el carrito. **No está listo para recibir pagos ni comprometer entregas.**

## Hallazgos y decisiones

| Prioridad | Evidencia | Intervención y condición pendiente |
|---|---|---|
| Bloqueante | La región se crea con el proveedor manual de Medusa. No había proveedor Webpay, registro de intento, callback ni conciliación. | Se bloqueó por HTTP 503 la creación de colecciones, sesiones y cierre de carritos por Store. El formulario explica que solo guarda datos. Mantener los bloqueos hasta verificar el flujo de pago completo. |
| Bloqueante | Las 17 variantes de catálogo nacen con `manage_inventory: false`. La receta DEMO es un borrador sin precio. El despacho inicial cuesta cero y cubre Chile para desarrollo. | El planificador modela una jornada con datos ingresados. Antes de vender, cargar recetas y unidades verificadas, existencias de Taller Neni, zonas, tarifas y ventanas reales. |
| Alta | La inicialización eliminaba productos ajenos al catálogo, incluso borradores. | Se quitó el borrado. Se repitió la carga y se comprobó que la receta de prueba subsiste. La prueba de 17 publicados corresponde exclusivamente a una base de referencia. |
| Alta | El control de frecuencia aceptaba cabeceras de cliente sin verificar el origen. | Se usa el socket o la cabecera reemplazada por Caddy en la red aislada. La tabla local está acotada. Falta limitación compartida y validación de la cadena de proxies. Con Cloudflare, el par inmediato puede ser una IP del CDN. |
| Alta | Faltaba exclusión de archivos privados del contexto Docker. La selección del contenedor para respaldo era ambigua. | Se añadió .dockerignore, plantilla de producción, variables obligatorias, controles de secretos y CORS, selección por proyecto Compose y validación del índice del respaldo antes de publicarlo. No se probó una restauración completa. |
| Alta | La API pública de checkout utiliza el identificador del carrito y la clave de canal. | Se exige canal válido, región compatible y CLP. La clave publicable no identifica al comprador. Antes del lanzamiento, revisar propiedad de carritos autenticados y de invitado, caducidad, retención de domicilios, permisos de administradores y registros de acceso. |
| Media | Un fallo de red eliminaba la referencia local al carrito. | Ahora se conserva para reintentar. La tienda distingue carrito perdido de servicio temporalmente indisponible. |
| Media | Dos colores usaban el nombre de archivo como identificador de producto. | Se corrigieron `doce-rosas` y `rosas-rosadas-eucalipto`. Se mantuvieron los precios y los enlaces públicos. |
| Media | La integración continua automática solo contempla v2 y v3. La guía histórica menciona una plantilla que no estaba versionada. | Se amplió el chequeo local. La plantilla vigente está en infra/prod/.env.example. Los workflows y documentos históricos siguen intactos. Antes de liberar, añadir v3.1 y corregir la comparación fija con origin/v2 en CI. |

## Actualización del 28 de diciembre de 2026

La [investigación de alojamiento](docs/HOSTING_NENI.md) documenta el ensayo local de solo lectura y los presupuestos. La [guía de producción](docs/PRODUCTION_CHILE_GUIDE.md) reemplaza la ruta de puertos públicos por un túnel opcional y separa el origen del panel. Se verificó en Caddy el reemplazo de la cabecera de IP con un proxy simulado y se restauró una copia cifrada en PostgreSQL aislado. Pendientes de verificar en destino, el conector real, MFA, imágenes de contenedor, respaldos externos, latencia y capacidad con transacciones. La opción estática para WhatsApp no requiere Medusa expuesto. Los bloqueos de pago siguen vigentes.

## Orden de trabajo antes del primer cobro

1. Denise valida las recetas de cada variante, los materiales sustituibles, el tiempo de preparación, las pérdidas, los sábados y la eventual extensión de las 18 h. No extrapolar la receta de ejemplo al catálogo. Definir comunas, costos y tiempos de viaje.
2. Persistir la jornada y los movimientos de inventario. Consolidar reservas por producto y fecha, stock disponible y minutos en una única operación concurrente con expiración. Probar que dos carritos no toman el último cupo y que una cancelación libera una sola vez. Ofrecer la primera fecha alternativa factible.
3. Implementar un [proveedor de pagos Medusa](https://docs.medusajs.com/resources/commerce-modules/payment/payment-provider). Calcular el total CLP en servidor con despacho, reservar antes de redirigir y persistir referencia única, intento, sesión, vencimiento y estado. Mantener credenciales exclusivamente en el servidor.
4. Validar el retorno de [Webpay Plus](https://www.transbankdevelopers.cl/documentacion/webpay) contra el intento persistido. Verificar token, referencia, sesión, importe y resultado confirmado en servidor. Conciliar respuestas ambiguas y repetir el retorno sin duplicar autorización, reserva ni orden. Ensayar rechazo, abandono, expiración, caída tras autorización, reversa y devolución. El programa local del SDK solo demuestra el contrato en memoria.
5. Asociar orden confirmada, preparación, embalaje y entrega. Registrar mermas reales por material y motivo, discrepancias y devoluciones. Confirmar notificaciones y emisión tributaria antes del lanzamiento.
6. Validar en preproducción Redis, recuperación después de reinicio, HTTPS, acceso Admin, monitoreo y restauración de una copia externa. Revisar las reglas reales de firewall y puertos publicados. No se instaló software en una VM del negocio.

## Pruebas y límites de la revisión

| Prueba | Resultado |
|---|---|
| Instalación reproducible | Node 24.24.0 y pnpm 10.34.6, lockfile congelado con scripts de instalación omitidos en la revisión. Hay un aviso de compatibilidad de picomatch en el empaquetador de Admin. |
| Verificación local | 37 casos Jest y 17 casos Node, compilación estática de dos páginas y build de Medusa. El linter informa 17 advertencias por importes enteros en CLP. Los valores se compararon con el catálogo, sin dividir por 100. |
| Medusa y PostgreSQL 15.20 | Migraciones, bootstrap repetido, precios, canal, ubicación, cuatro materiales de demostración y capacidad de tres kits. Se usó una base temporal, sin Docker y con eventos y bloqueo en memoria. |
| HTTP y navegador | Se verificaron carrito vacío, rechazo de total del navegador, despacho, retiro sin dirección residual, bloqueo de pago y cierre. En Chromium móvil, Ophelia a $42.000 desde enlace directo hasta recarga del checkout con datos guardados. |
| Taller | Comando local y endpoint de administración comprobados con respuestas 401, 200 y 400. La pantalla se compiló. Falta una prueba visual del panel con la sesión de Denise y datos reales. |
| Webpay | Siete pruebas simuladas. El SDK creó una transacción de integración por $1.000 y consultó su estado INITIALIZED con monto, orden y sesión coincidentes. Se necesitó habilitar el proxy del entorno. No se verificó autorización externa ni se cobró. |
| Dependencias | El análisis de producción bajó de 4 críticas, 28 altas, 35 moderadas y 4 bajas a 11 moderadas. El análisis completo también quedó en 11 moderadas. Repetir al cambiar el lockfile. |

Las alertas moderadas se concentran en uuid, instrumentación PostgreSQL, minimatch, i18next, glob, css-what y cron-parser. Revisar las rutas transitivas con `pnpm audit --json` y actualizar las dependencias que las introducen. Los overrides de package.json requieren seguimiento, en especial el cambio mayor de GraphQL Tools. La compilación y el recorrido de compra no cubren todas las funciones administrativas. No se realizó una auditoría externa, una prueba de carga ni una certificación de pagos.
