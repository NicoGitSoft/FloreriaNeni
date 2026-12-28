# Florería Neni · Decisión de alojamiento para Chile

Revisión del 28 de diciembre de 2026 · Santiago · rama `v3.1` · pesos chilenos. [Pasos de operación y recuperación](PRODUCTION_CHILE_GUIDE.md).

## Decisión para el taller

**Hoy usaría Cloudflare Pages y confirmación por WhatsApp.** La SpA ya tiene `florerianeni.cl` y cuenta de Cloudflare. El alojamiento de una vitrina estática puede costar $0 mensuales. La colección se genera desde Medusa en la laptop. Al apagarla, las fotos, las fichas, el buscador y los enlaces siguen disponibles. La versión se actualiza al volver a generar y publicar. Un pedido se confirma a mano después de revisar flores, precio, cupo, comuna y horario. No requiere una VM pública, tarjeta del cliente ni una API abierta.

**Para ensayar la tienda completa**, usaría la instalación local existente. Si hace falta probar desde fuera durante varios días, probaría Oracle A1 en Santiago sujeto a cupo, elegibilidad, condiciones y compatibilidad ARM64. No presupuestaría ingresos que dependan de esa instancia. Con tráfico bajo justo se corre el riesgo de perderla por inactividad.

**Para reservas en línea y ventas que dependan de Medusa**, mantendría Pages y cotizaría primero **EcoHosting XS mensual en Santiago**. Mi condición es que confirmen $29.900 finales, acceso administrativo Linux, Docker, red saliente de Tunnel, transferencia, espacio, factura y recuperación. Su precio publicado incluye una propuesta de imágenes de la VM dos veces por semana. Frente a los $29.274 presupuestados para Vultr con respaldo, son $626 más al mes. Me parece una diferencia razonable por soporte local y pesos chilenos. Hay que medir el disco de 30 GB, evitar compilar allí y dejar al menos 30 % libre.

Si el precio es más IVA ($35.581), no hay acceso suficiente o falta disco, priorizaría **Vultr 2 vCPU / 4 GB en SCL con copia**, si vuelve a haber stock. En la consulta de disponibilidad de esta investigación solo apareció la VC2 de 1 GB en SCL, aunque el tarifario incluye 4 GB. **No compraría la de 1 GB para todo el conjunto**. Como contingencia regional, probaría Lightsail en São Paulo si el alojamiento en Brasil fuera aceptable para la SpA y las mediciones desde Chile lo justificaran. No comprometería un plan anual en desarrollo.

## Qué se puede vender en la opción gratuita

- La [plataforma de desarrolladores de Cloudflare](https://www.cloudflare.com/service-specific-terms-developer-platform/) admite alojamiento de contenido. En las [condiciones generales](https://www.cloudflare.com/terms/) revisadas no encontré una exclusión comercial general para mostrar ramos propios y captar pedidos por WhatsApp. El apartado 2.2.1(h) restringe recopilar o procesar información de tarjetas de crédito en sitios que reciban servicios gratuitos. El 2.6 permite terminar el servicio gratis. Revisar los términos que acepte la SpA antes de lanzar.
- La vitrina gratuita no incluye pago web, carrito operativo, gestión en tiempo real, correo comercial ni garantías de continuidad. Si se ofrecen pagos con tarjeta, el [formulario alojado de Webpay Plus](https://www.transbankdevelopers.cl/documentacion/webpay-plus) recibe los datos. No pedirlos en Neni, WhatsApp, formularios, registros ni analítica. Antes de integrar, confirmar por escrito el alcance respecto de tokens y retornos o contratar un canal compatible. La cuota de alojamiento y la comisión por venta son partidas independientes.
- [Pages](https://developers.cloudflare.com/pages/functions/pricing/) sirve estáticos sin cargo por solicitud. [Límites Free](https://developers.cloudflare.com/pages/platform/limits/) de 20.000 archivos por sitio, 25 MiB por archivo y 500 compilaciones mensuales en la integración de compilación. En la propuesta se compila localmente y se sube la salida. No hay funciones invocadas por las visitas ni necesidad de contratar Workers. Pages no ejecuta por sí solo el proceso persistente de Medusa, PostgreSQL y Redis.
- Alojamiento comercial no equivale a permiso para operar. Antes de vender, confirmar con el SII el inicio de actividades, giro y documentos tributarios de la SpA. Consultar patente y uso del departamento con la Municipalidad de Santiago aunque no haya atención al público. Revisar permiso del dueño, copropiedad y tratamiento de datos. Verificar identificación del vendedor, stock, precio total, despacho, cambios, retracto aplicable y canales de contacto. Evitar publicar domicilios personales innecesarios. La revisión tributaria y municipal sigue pendiente.

## Suscripciones y capacidad

| Servicio | Recursos relevantes | Cobro publicado | Condición que define la decisión |
|---|---|---:|---|
| Cloudflare Pages Free | DNS, HTTPS, estáticos | $0 | Vitrina o frontend estático. La tienda normal consulta Medusa |
| Oracle Cloud Always Free A1 | ARM, hasta 2 OCPU y 12 GB entre instancias, 200 GB combinados, 5 copias de volumen y 10 TB salientes al mes | $0 dentro de cuotas | Región principal, capacidad, términos de la cuenta y riesgo de recuperación. Sin SLA en Free |
| Vultr VC2 SCL | 2 vCPU, 4 GB, SSD 80 GB, 3.072 GB de tráfico | US$20 al mes, US$0,027 por hora según API | Copia automática +20 %. El almacenamiento de bloques adjunto queda fuera. Confirmar disponibilidad al comprar |
| EcoHosting XS Santiago | 4 cores, 4 GB, SSD 30 GB, KVM | $29.900 al mes | Confirmar IVA, costo de restauración, límites y acceso. S con 6 GB y 60 GB a $39.900 |
| AWS Lightsail Linux con IPv4 | 2 vCPU, 4 GB, SSD 80 GB, 4 TB anunciados | US$24 al mes | Región de São Paulo listada. Comprobar transferencia regional, instantáneas y precio final. Sin crédito inicial en el cálculo |
| VPSChile Linux 4.1 | 4 GB, SSD 80 GB, 2 TB, root, copia semanal anunciada | $69.990 más IVA al mes | Costo alto para el inicio. Confirmar ubicación y soporte por contrato |

Las CPU compartidas y dedicadas no son intercambiables. Ninguna cifra de recursos demuestra cuántas órdenes procesará la aplicación. En Oracle, para un mes de 31 días, 2 × 744 = 1.488 horas OCPU y 12 × 744 = 8.928 GB-hora frente a topes de 1.500 y 9.000. La prueba de crédito temporal es distinta. Oracle puede recuperar instancias si durante siete días se cumplen a la vez CPU p95, red y, para A1, memoria por debajo de los umbrales del 20 %. Nunca generaría carga ficticia para eludirlo. Confirmar el contrato de la cuenta antes de usarla con ventas. En cuentas de pago, activar alertas y cuotas. Un aviso de gasto no constituye por sí solo un tope.

### Fuentes consultadas para contratar

- [Oracle, cuotas y recuperación](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) · [FAQ de nivel gratuito](https://www.oracle.com/cloud/free/faq/) · [regiones](https://www.oracle.com/cloud/public-cloud-regions/). Elegir la región principal al crear la cuenta. No asumir que hay máquinas libres.
- [Vultr, catálogo VC2](https://api.vultr.com/v2/plans?type=vc2) · [regiones](https://api.vultr.com/v2/regions) · [stock VC2 de Santiago](https://api.vultr.com/v2/regions/scl/availability?type=vc2) · [respaldos](https://docs.vultr.com/products/storage/backups/faq). La API de stock cambia.
- [EcoHosting VPS general](https://ecohosting.cl/cloud-hosting-vps/) · [VPSChile](https://www.vpschile.cl/) · [Lightsail, precios](https://aws.amazon.com/lightsail/pricing/) y [regiones del servicio](https://docs.aws.amazon.com/general/latest/gr/lightsail.html). Confirmar en el pedido mensual, sin panel de pago ni licencias Windows.
- [NIC Chile](https://www.nic.cl/dominios/tarifas.html) · [dólar observado del SII](https://www.sii.cl/valores_y_fechas/dolar/dolar2026.htm) · [tasa general del IVA](https://www.sii.cl/preguntas_frecuentes/impuestos_mensuales/001_130_0572.htm).

## Presupuesto comparable

Uso $1.025 por dólar como tipo de planificación, cercano al promedio parcial de diciembre de $1.022,99 mostrado por el SII al consultar. Sobre el precio en USD reservo 19 % como escenario de caja. Confirmar moneda de tarjeta, comisión bancaria, factura, retención e IVA con el contador. No volver a sumar IVA si ya viene incluido. El monto publicado de EcoHosting se usa tal cual mientras se cotiza. Ejemplo de sensibilidad para US$24 con esa provisión, $27.132 a $950 por dólar y $31.416 a $1.100.

Los totales incluyen una reserva de renovación de dominio de $9.990 anuales, exenta según NIC. El dominio ya está comprado, por lo que el pago efectivo depende de la fecha de vencimiento. Precios constantes, sin promociones. El costo de la persona que administra, la pasarela y el negocio se estiman aparte.

| Opción | Hosting al mes | 12 meses | 24 meses | 36 meses | Año 1 con pauta diaria |
|---|---:|---:|---:|---:|---:|
| Pages con WhatsApp | $0 | $9.990 | $19.980 | $29.970 | $1.104.990 |
| Pages y Oracle dentro de cuota | $0 | $9.990 | $19.980 | $29.970 | $1.104.990 |
| Vultr básico | $24.395 | $302.730 | $605.460 | $908.190 | $1.397.730 |
| Vultr con copia | $29.274 | $361.278 | $722.556 | $1.083.834 | $1.456.278 |
| EcoHosting XS | $29.900 | $368.790 | $737.580 | $1.106.370 | $1.463.790 |
| Lightsail sin instantánea | $29.274 | $361.278 | $722.556 | $1.083.834 | $1.456.278 |
| VPSChile 4.1 | $83.288 | $1.009.446 | $2.018.892 | $3.028.338 | $2.104.446 |

**La publicidad pesa más que la VM.** A $3.000 diarios son $21.000 por semana, $90.000 por 30 días y $1.095.000 por 365 días, si se mantiene activa. Cuatro o cinco pedidos semanales equivalen a unos 17–22 por mes medio. Si todos fueran atribuibles al anuncio, cada pedido costaría entre $4.200 y $5.250 de pauta. No es un costo por cliente nuevo verificado. EcoHosting repartiría otros $1.380–$1.725 por pedido usando 52 semanas. **Con $8.000 de contribución neta incremental por ramo como ejemplo**, cuatro pedidos adicionales al mes cubrirían el XS. También serviría ahorrar $29.900 mensuales de trabajo manual o pérdidas. Para comparar, restar al ingreso neto flores, merma, papeles, mano de obra, costos variables de captación, despacho asumido, devoluciones y comisión real de cobro.

### Partidas que conviene presupuestar por separado

- [Cloudflare Access Free](https://www.cloudflare.com/plans/zero-trust-services/) para los pocos operadores del taller, límite publicado de 50 usuarios. Los visitantes de la tienda no requieren cuenta. No presupuesta un plan personal de VPN para la SpA.
- Copia cifrada externa en [R2 Standard](https://developers.cloudflare.com/r2/pricing/) como alternativa. Cuota mensual de 10 GB-mes, 1 millón de operaciones A y 10 millones B. Revisar el cambio anunciado desde US$0,015 a US$0,0185 por GB-mes para altas desde enero de 2027 y suscripciones previas desde el 15 de marzo de 2027. Con 30 copias completas de 0,5 GB serían 15 GB estables y unos US$0,093 por 5 GB excedentes a la nueva tarifa, antes de impuestos y redondeos. Medir las fotos, el tráfico saliente del origen y los archivos temporales. Aislar credenciales y conservar una copia en otro dominio de fallo.
- Buzón corporativo, correo transaccional, licencia opcional del panel, boletas electrónicas, pasarela, monitoreo, horas de mantenimiento y soporte fuera de horario no están contratados. Para estimar operación sumar horas × costo por hora más los abonos mensuales, envíos de correo y cobros por transacción. Cada $10.000 mensuales extra agrega $360.000 en tres años. En el modelo se pueden incluir como extras. Cotizar cierre de cuenta, exportación, IPv4 y salida de datos.
- En [la guía](PRODUCTION_CHILE_GUIDE.md) hay una ruta de salida. No hace falta Kubernetes, balanceador dedicado ni una base administrada al inicio si se acepta el riesgo de una sola VM y hay capacidad para operarla.

## Demanda y medición

**Datos del taller**. Cuatro a cinco pedidos por semana con pauta básica, cerca de 150 en el evento San Valentín y 89 seguidores en Instagram. Predominan Facebook y WhatsApp. Los seguidores no representan la audiencia del sitio. Se desconoce la fracción que visitaría la web, el número de sesiones, el intervalo del evento y su hora punta. Los 150 no se suman a un año de semanas típicas y no se atribuyen a una preventa ni a un solo día.

Tomo 4,5 pedidos por semana para escenarios de sensibilidad. Sesiones = pedidos × proporción que usa la web ÷ conversión de sesión en pedido asistido. Visitantes aproximados = sesiones ÷ 1,25, supuesto de repetición por período. Estas tasas no proceden de estadísticas de la florería. Para el evento supongo que el 2 % de las sesiones se inicia en el cuarto de hora más ocupado y que duran tres minutos. El solapamiento medio estimado es inicios × 3 ÷ 15 bajo llegadas repartidas y ritmo similar antes de la ventana. No representa un tope.

| Escenario | Fracción web | Conversión | Sesiones por semana | Visitantes por semana | Sesiones del evento | Inicios en 15 min | Activas medias en punta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Predomina chat directo | 25 % | 5 % | 22,5 | 18 | 750 | 15 | 3 |
| Planificación inicial | 50 % | 3 % | 75 | 60 | 2.500 | 50 | 10 |
| Mayor uso de la web | 75 % | 2 % | 168,75 | 135 | 5.625 | 112,5 | 22,5 |

En el centro hay unas 11 sesiones por día ordinario y unos 2.000 visitantes en todo el evento bajo esas hipótesis. Si la concentración sube de 2 % a 5 %, las activas medias suben de 10 a 25. En el catálogo dinámico, 50 aperturas × 4 consultas ÷ 900 segundos son 0,22 lecturas iniciales por segundo en promedio. No incluyen usuarios que vuelven, ráfagas, bots, carrito ni escrituras. La vitrina requiere cero consultas del visitante a Medusa.

**Primeras cuatro semanas**. Configurar analítica de páginas y rendimiento con privacidad revisada. Etiquetar origen de campañas con enlaces separados, p. ej. `?utm_source=facebook&utm_medium=paid_social&utm_campaign=rosas`. Registrar agregados por intervalo, visitas, clics a WhatsApp, pedidos efectivamente confirmados, canal, margen y rechazos por cupo. Un clic no certifica una venta. Hasta contar con atribución confiable, registrar el origen manualmente en el taller. Excluir bots, pruebas y equipo. No guardar en URLs ni eventos nombres, teléfonos, direcciones o dedicatorias. Revisar cada semana sesiones por pedido, hora punta, gasto atribuido y diferencia entre visitantes y sesiones según la definición de la herramienta. Mantener los mensajes directos en una columna aparte. Para San Valentín planificar por día y ventana del taller, incluso si la web soporta más demanda.

### Pruebas repetibles y límites

Ejecutar desde la raíz, con Node y pnpm del proyecto. El HTML se puede abrir sin conexión, no guarda valores y admite impresión.

```bash
pnpm neni:costos
pnpm neni:costos dolar=1100 web=75 conversion=2 punta=5 dias=180 extras=10000
node scripts/neni-costos.mjs --html > Presupuesto-Neni.html
# Solo con una base de laboratorio y Medusa local ya iniciado
pnpm neni:medir
```

Medición de referencia de la aplicación compilada desde `beff5b6` en entorno Linux compartido, límite del entorno de 2 CPU y 8 GiB, Node 24.22.3, Medusa 2.21.2 en modo producción compartido, PostgreSQL 15 y Redis 7 locales desechables, catálogo inicial de 17 productos. Se aplicaron migraciones, reindexación y carga inicial antes de medir. Cada apertura solicita temporada, reseñas y región, luego productos con precios CLP. Una apertura de calentamiento y 20 tandas por nivel, pausa de 150 ms. Percentil por rango más próximo. No se registran claves ni se generan carritos.

| Aperturas simultáneas por tanda | Completadas | Mediana | p95 | Máximo | Fallos |
|---:|---:|---:|---:|---:|---:|
| 1 | 20 | 22 ms | 43 ms | 76 ms | 0 |
| 3 | 60 | 29 ms | 55 ms | 117 ms | 0 |
| 6 | 120 | 47 ms | 57 ms | 59 ms | 0 |
| 10 | 200 | 53 ms | 112 ms | 178 ms | 0 |

Son 400 aperturas de API, 1.600 solicitudes y 50.850 bytes JSON decodificados por apertura. El máximo residente observado del proceso Medusa en esa ejecución fue 458 MiB, sin contar PostgreSQL, Redis, Docker, sistema ni compilación. El ensayo no impuso 4 GB, no probó ARM, tráfico real, cola prolongada, reservas o pagos. Con 20 observaciones el p95 individual es poco estable.

La salida estática ronda 51 MiB, unos 179 archivos y un máximo de 2,36 MiB por pieza. Eso es el despliegue completo. En una primera visita local de Chromium a 390 px sin desplazamiento se transfirieron unos 2,65 MB con servidor simple, sin fuentes externas y con movimiento reducido. Equivaldría a unos 6,6 GB para 2.500 aperturas sin caché de esa vista. El uso real depende de fichas, desplazamiento, fuentes, compresión y caché. Se verificaron búsqueda, detalle y enlace de WhatsApp en Chromium y WebKit de laboratorio, sin llamadas del visitante a Medusa. No es una medición en un teléfono físico chileno.

**Criterio de salida a producción**. Probar desde fibra y red móvil de Santiago durante tres franjas. Registrar TTFB, LCP móvil p75 objetivo ≤2,5 s, INP ≤200 ms y CLS ≤0,1. En staging con datos sintéticos ensayar navegación, ficha, carrito y confirmación sin dinero real durante 15 minutos al doble del pico medido. Repetir bajo ráfagas, con caché fría, concurrencia por último cupo y caídas de Redis. Presupuesto inicial de API p95 ≤500 ms para catálogo desde Chile, errores 5xx <1 %, sin órdenes duplicadas ni pérdidas. Si CPU supera 70 % o memoria 80 % durante 15 minutos repetidamente, o disco supera 70 %, inspeccionar consultas, conexiones, colas y archivos antes de crecer. Ampliar a 6–8 GB si es memoria, separar worker si son tareas, mover fotos a objetos si es disco. Separar PostgreSQL cuando RPO, mantenimiento o contención lo requieran. Una segunda API requiere sesiones, límites de frecuencia, bloqueos y archivos compartidos.
