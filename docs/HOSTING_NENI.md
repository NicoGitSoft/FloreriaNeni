# Florería Neni · Decisión de alojamiento para Chile

Revisión del 28 de diciembre de 2026 · Santiago · rama `v3.1` · pesos chilenos. [Pasos de operación y recuperación](PRODUCTION_CHILE_GUIDE.md).

## Decisión para el taller

**Elijo Cloudflare Pages y una sola VM en Santiago.** El frontend normal de Astro se compila fuera de la VM y se publica desde `dist`. El navegador pide los datos a Medusa por HTTPS. Dentro de la VM van Docker Compose, Medusa con su worker, PostgreSQL 15, Redis 7, Caddy y cloudflared. El dominio permanece en la cuenta de Neni. El taller conserva una copia cifrada independiente. La [guía de recuperación](RECUPERACION_NENI.md) y las [preguntas de ingeniería](PREGUNTAS_INFRA.md) detallan las decisiones.

**Durante el desarrollo** elegiría Oracle Cloud, Chile Central (Santiago), Ubuntu ARM64, VM.Standard.A1.Flex de 2 OCPU, 12 GB y 60 GB de arranque. Solo si la cuenta permite ese uso, da cupo gratuito y la imagen supera las pruebas ARM. Costo objetivo $0 por mes. Si falta capacidad, mantener el laboratorio local y publicar solo la vitrina separada hasta necesitar la API remota. No contratar un año ni depender de créditos promocionales.

**Para recibir pedidos que dependan del backend** elegiría Vultr VC2 en SCL, Linux x86-64 de 2 vCPU, 4 GB y SSD de 80 GB, con copia automática. Presupuesto $29.274 CLP mensuales. Reduce el riesgo de recuperación por inactividad y aumenta el espacio frente a los 30 GB de EcoHosting XS por un importe similar. La API de stock pasó de no incluir a incluir `vc2-2c-4gb` entre consultas del mismo día. Verificar stock al desplegar. La instantánea acelera recuperar el SO. Conservar también la copia portable en casa. Si SCL se agota, segunda opción EcoHosting XS, sujeto a que confirme IVA, Docker, transferencia, red de salida y restauración. Escalar al S si no queda 30 % de disco libre. La ventaja del proveedor chileno es soporte y cobro local. Para mantener operación manual con WhatsApp basta el piloto si sus condiciones comerciales lo permiten.

**Si falla la VM**, publicar la última `dist-vitrina` previamente preparada, mostrar disponibilidad sujeta a confirmación y registrar solicitudes manuales con identificador. El sitio dinámico depende de la API incluso para el catálogo. El cambio de versión es manual. Recuperar en un destino aislado, conciliar y abrir otra vez. El checkout actual guarda preferencias y los cobros siguen bloqueados. La recuperación portable entre arquitecturas evita tener que trasladar el disco ARM a x86.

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

| Opción | Hosting al mes | 12 meses | 24 meses | 36 meses |
|---|---:|---:|---:|---:|
| Pages con WhatsApp | $0 | $9.990 | $19.980 | $29.970 |
| Pages y Oracle dentro de cuota | $0 | $9.990 | $19.980 | $29.970 |
| Vultr básico | $24.395 | $302.730 | $605.460 | $908.190 |
| Vultr con copia | $29.274 | $361.278 | $722.556 | $1.083.834 |
| EcoHosting XS | $29.900 | $368.790 | $737.580 | $1.106.370 |
| Lightsail sin instantánea | $29.274 | $361.278 | $722.556 | $1.083.834 |
| VPSChile 4.1 | $83.288 | $1.009.446 | $2.018.892 | $3.028.338 |

Con 4–5 pedidos por semana y 52 semanas al año, los $29.274 de alojamiento distribuidos entre todos los pedidos equivalen a unos $1.351–$1.689 por pedido. Es una imputación de costo fijo. Cuatro pedidos incrementales con $8.000 de contribución neta cada uno cubrirían ese mes como ejemplo. El presupuesto incluye solo infraestructura y renovación.

### Partidas que conviene presupuestar por separado

- [Cloudflare Access Free](https://www.cloudflare.com/plans/zero-trust-services/) para los pocos operadores del taller, límite publicado de 50 usuarios. Los visitantes de la tienda no requieren cuenta. No presupuesta un plan personal de VPN para la SpA.
- Copia cifrada externa en [R2 Standard](https://developers.cloudflare.com/r2/pricing/) como alternativa. Cuota mensual de 10 GB-mes, 1 millón de operaciones A y 10 millones B. Revisar el cambio anunciado desde US$0,015 a US$0,0185 por GB-mes para altas desde enero de 2027 y suscripciones previas desde el 15 de marzo de 2027. Con 30 copias completas de 0,5 GB serían 15 GB estables y unos US$0,093 por 5 GB excedentes a la nueva tarifa, antes de impuestos y redondeos. Medir las fotos, el tráfico saliente del origen y los archivos temporales. Aislar credenciales y conservar una copia en otro dominio de fallo.
- Buzón corporativo, correo transaccional, licencia opcional del panel, boletas electrónicas, pasarela, monitoreo, horas de mantenimiento y soporte fuera de horario no están contratados. Para estimar operación sumar horas × costo por hora más los abonos mensuales, envíos de correo y cobros por transacción. Cada $10.000 mensuales extra agrega $360.000 en tres años. En el modelo se pueden incluir como extras. Cotizar cierre de cuenta, exportación, IPv4 y salida de datos.
- En [la guía](PRODUCTION_CHILE_GUIDE.md) hay una ruta de salida. No hace falta Kubernetes, balanceador dedicado ni una base administrada al inicio si se acepta el riesgo de una sola VM y hay capacidad para operarla.

## Tráfico y latencia

El navegador recibe HTML, JS y fotos versionadas de Pages por HTTPS. Las llamadas de datos se dirigen directamente al hostname de API, sin pasar por un proceso Astro. La VM se conecta a Cloudflare por un túnel saliente. Medusa consulta PostgreSQL y Redis por el puente Docker local. La propuesta evita tanto una segunda VM como llamadas de base de datos sobre Internet. Una alternativa más simple de operar si se abandona Pages es servir el mismo `dist` en Caddy con rutas /store y /static. Requiere adaptar el proxy, las rutas y el despliegue. Compartir origen elimina parte de CORS pero vuelve a concentrar los fallos.

Ejemplo de mes con 2.500 aperturas, en GB decimales. Es una simulación editable. La ventana mensual de red se configura aparte de la duración del evento. Para una semana típica × 52/12 se obtienen 325 aperturas al mes en el escenario central.

| Flujo | Cálculo | Volumen |
|---|---|---:|
| Pages → visitantes | 2.500 × 2,65 MB de vista inicial | 6,625 GB |
| API → visitantes | 2.500 × 50.850 bytes de JSON decodificado | 0,127 GB |
| Fotos nuevas en /static | 0 en el ejemplo. Cada MB por apertura servido por origen añade 2,5 GB | variable |
| Medusa → Telegram | 150 pedidos × 3 avisos × 10 kB presupuestados por intercambio | 0,0045 GB |
| VM → casa | 30 × 0,5 GB de copias completas | 15 GB |
| Almacén de objetos → casa | una imagen de 20 GB transferidos | 20 GB |
| Salida estimada VM + objetos, si comparten proveedor | sin Pages | **35,132 GB** |

Presupuesto de orden de magnitud. No incluye todo el tráfico de bots, cabeceras, TLS, consultas de administración o reintentos. Sustituirlo por bytes de salida del panel del proveedor y muestras de red reales. Las fotos subidas, despliegues y restauraciones entran al destino y salen del origen. Copiar dos veces desde la VM duplica esos bytes. Cloudflare no absorbe la descarga SFTP. En OCI la primera franquicia mensual publicada es 10 TB. La [tarifa de salida de Sudamérica B93455](https://apexapps.oracle.com/pls/apex/cetools/api/v1/products/?partNumber=B93455&currencyCode=USD) en cuenta de pago es US$0,025/GB sobre la franquicia según la consulta. Confirmar tramo y región al contratar. En Vultr revisar [saldo y prorrateo](https://docs.vultr.com/platform/billing/view-bandwidth-usage) de la cuota de 3.072 GB y precio de excedente en SCL antes de autorizar consumo extra. Con 5 GB por copia diaria son 150 GB al mes. Con 5 GB cada hora son 3.600 GB en 30 días. Para ventas usar respaldo base y WAL incremental.

A 80 % del caudal nominal, minutos = GB × 8.000 ÷ (Mbps × 0,8 × 60). Descargar 20 GB con 100 Mbps lleva unos 33 min y subirlos con 20 Mbps unos 167 min. Recuperar 0,5 GB con la misma subida toma unos 4 min. Contar además aprovisionamiento, verificación, descifrado, importación y conciliación. Los GB de disco virtual, de instantánea comprimida y de archivo transferido pueden diferir.

**Latencia.** Separar Pages y VM añade otro origen. La primera llamada puede pagar DNS, negociación TLS y OPTIONS de CORS por la clave publicable. El tiempo hasta el primer byte incluye el viaje al nodo Cloudflare, al origen por el túnel y el procesamiento. Productos necesita región, por lo que esas consultas se encadenan. Medir en red móvil y fibra con la pestaña Red del navegador, primero sin caché, luego con conexiones reutilizadas. Registrar OPTIONS, TTFB de región y productos, LCP y fallos. Comparar la misma compilación con API bajo el mismo dominio si se exceden los objetivos. No hay mediciones reales Chile → Cloudflare → SCL en esta revisión.

## Servicios externos y agentes

- [Telegram Bot API](https://core.telegram.org/bots/api#sendmessage) y [FAQ](https://core.telegram.org/bots/faq). Propuesta de avisos al equipo en un chat autorizado siete días antes, el día anterior y la mañana de la entrega. Guardar horario America/Santiago y vencimiento UTC, recalcular al reprogramar y registrar estado en una tabla de salida transaccional con índice de pendientes. Un worker local toma lotes con bloqueo, libera el bloqueo antes de la solicitud HTTPS y usa un identificador único por pedido, evento y revisión. Recuperar pendientes después de reiniciar, descartar avisos obsoletos, reintentar temporalmente con espera creciente y revisión de casos ambiguos. El bot no necesita webhook para enviar. Para recibir elegir webhook autenticado o long polling. Usar solo folio y enlace protegido al panel. Nunca enviar datos de clientes ni secretos a Telegram.
- [Codex CLI](https://developers.openai.com/codex/cli/) en desarrollo aislado, con permisos mínimos y revisión humana. Costos y límites dependen de la modalidad de acceso. Evitar acceso a la VM de ventas, volúmenes, secretos y clientes. Para inferencia, [Nemotron 3 Nano 30B-A3B de NVIDIA](https://huggingface.co/nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-BF16) sirve como ejemplo de escala. Unos 30 mil millones de parámetros × 2 bytes BF16 son 60 GB. A cuatro bits teóricos serían 15 GB antes de caché, sobrecarga y contexto. La activación parcial no reduce automáticamente los pesos residentes. Revisar licencia, datos y rendimiento en un equipo aparte. No reservar CPU de la tienda para ese modelo.
- Para APIs nuevas documentar destino, datos compartidos, claves y permisos, tiempo máximo, frecuencia, cuota, costo, reintentos y forma de operación si falla. Toda escritura externa debe tolerar duplicados. Los recordatorios y agentes son diseños pendientes, sin cargos ni mensajes enviados.

## Demanda y medición

**Datos del taller**. Cuatro a cinco pedidos por semana, cerca de 150 en el evento San Valentín y 89 seguidores en Instagram. Predominan Facebook y WhatsApp. Los seguidores no representan la audiencia del sitio. Se desconoce la fracción que visitaría la web, el número de sesiones, el intervalo del evento y su hora punta. Los 150 no se suman a un año de semanas típicas y no se atribuyen a una preventa ni a un solo día.

Tomo 4,5 pedidos por semana para escenarios de sensibilidad. Sesiones = pedidos × proporción que usa la web ÷ conversión de sesión en pedido asistido. Visitantes aproximados = sesiones ÷ 1,25, supuesto de repetición por período. Estas tasas no proceden de estadísticas de la florería. Para el evento supongo que el 2 % de las sesiones se inicia en el cuarto de hora más ocupado y que duran tres minutos. El solapamiento medio estimado es inicios × 3 ÷ 15 bajo llegadas repartidas y ritmo similar antes de la ventana. No representa un tope.

| Escenario | Fracción web | Conversión | Sesiones por semana | Visitantes por semana | Sesiones del evento | Inicios en 15 min | Activas medias en punta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Predomina chat directo | 25 % | 5 % | 22,5 | 18 | 750 | 15 | 3 |
| Planificación inicial | 50 % | 3 % | 75 | 60 | 2.500 | 50 | 10 |
| Mayor uso de la web | 75 % | 2 % | 168,75 | 135 | 5.625 | 112,5 | 22,5 |

En el centro hay unas 11 sesiones por día ordinario y unos 2.000 visitantes en todo el evento bajo esas hipótesis. Si la concentración sube de 2 % a 5 %, las activas medias suben de 10 a 25. En el catálogo dinámico, 50 aperturas × 4 consultas ÷ 900 segundos son 0,22 lecturas iniciales por segundo en promedio. No incluyen usuarios que vuelven, ráfagas, bots, carrito ni escrituras. La vitrina requiere cero consultas del visitante a Medusa.

**Primeras cuatro semanas**. Configurar analítica de páginas y rendimiento con privacidad revisada. Etiquetar origen de campañas con enlaces separados, p. ej. `?utm_source=facebook&utm_medium=paid_social&utm_campaign=rosas`. Registrar agregados por intervalo, visitas, clics a WhatsApp, pedidos efectivamente confirmados, canal, margen y rechazos por cupo. Un clic no certifica una venta. Hasta contar con atribución confiable, registrar el origen manualmente en el taller. Excluir bots, pruebas y equipo. No guardar en URLs ni eventos nombres, teléfonos, direcciones o dedicatorias. Revisar cada semana sesiones por pedido, hora punta, diferencia entre visitantes y sesiones según la definición de la herramienta. Mantener los mensajes directos en una columna aparte. Para San Valentín planificar por día y ventana del taller, incluso si la web soporta más demanda.

### Pruebas repetibles y límites

Ejecutar desde la raíz, con Node y pnpm del proyecto. El HTML se puede abrir sin conexión, no guarda valores y admite impresión.

```bash
pnpm neni:costos
pnpm neni:costos dolar=1100 web=75 conversion=2 punta=5 sesiones=5625 copia=5 extras=10000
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
