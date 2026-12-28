# Florería Neni · Preguntas de ingeniería para elegir y operar el alojamiento

Respuestas de diseño al 28 de diciembre de 2026. [Fuentes, costos y mediciones](HOSTING_NENI.md) · [Restauración y evidencia](RECUPERACION_NENI.md) · [Configuración](PRODUCTION_CHILE_GUIDE.md). Las metas indicadas son propuestas. Ninguna cuenta, tarea programada o integración externa se activa al leer esta guía.

## Dónde alojar la tienda

### ¿Dónde empezamos y cuánto desembolsamos?
Cloudflare Pages para la web y una A1 gratuita de Oracle en Santiago para el laboratorio si hay cupo. Objetivo mensual de $0 dentro de cuota, con la renovación del dominio aparte. Sin A1, mantener Medusa local para desarrollo.

### ¿Qué contratar cuando un pedido dependa de la disponibilidad?
Vultr VC2 de 2 vCPU, 4 GB y 80 GB en SCL con backup automático, US$24 mensuales. Al tipo proyectado y con provisión de impuestos equivale a $29.274. Probar la VM y la restauración antes de abrir ventas.

### ¿Por qué cambiar la preferencia anterior por EcoHosting?
Volvió a aparecer la opción de 4 GB en el inventario de Santiago de Vultr. Da 50 GB más de disco que XS y publica la cuota de transferencia. XS sigue como alternativa de facturación local si confirma precio final, salida de datos, acceso y recuperación.

### ¿Puedo vender con servicios gratuitos?
No encontré una prohibición general de mostrar productos propios en Pages. Confirmar términos de la cuenta comercial. Cloudflare restringe recoger o procesar datos de tarjetas en sitios gratuitos. Para un piloto usar confirmación manual y jamás pedir esos datos. Validar por separado el contrato y la pasarela antes de cobrar.

### ¿El dominio ya comprado sirve si cambiamos de VM?
Sí. Mantener NIC Chile y DNS bajo control de la SpA. Inventariar registros, MX, SPF, DKIM y DMARC antes de cambios. Cambiar el origen del túnel sin cambiar enlaces de clientes. Probar renovación, MFA y recuperación de la cuenta.

### ¿Y si prefiero tener todo en la VM?
Se puede servir Astro compilado con Caddy junto a Medusa adaptando las rutas del proxy. Simplifica el origen web. Una caída también se lleva el sitio y aumenta la transferencia de estáticos del servidor. Pages permite mantener una vitrina de emergencia separada.

### ¿Por qué Docker dentro de una VM?
La VM entrega Linux, CPU, red y almacenamiento. Compose reproduce los servicios y conecta sus volúmenes. Borrar un contenedor con el volumen sano permite recrearlo. Perder el disco de la VM exige una copia externa.

### ¿Hay garantías de capacidad en el plan gratuito?
No hay SLA de Free Tier. Elegir Santiago como región principal si se ofrece, verificar stock y condiciones. Oracle puede recuperar instancias ociosas bajo sus criterios publicados de siete días. No generar carga artificial para retener capacidad.

### ¿Cómo se obtuvieron 12 GB y cuándo se podría cobrar?
La cuota consultada de A1 es 1.500 OCPU-h y 9.000 GB-h mensuales, con 2 OCPU y 12 GB para Always Free. En 31 días se usan 1.488 y 8.928. Sumar los demás recursos de la cuenta. Volúmenes, exportaciones y otros servicios se miden aparte.

### ¿El plan gratuito reemplaza la formalización?
La SpA debe resolver inicio de actividades, DTE, patente y compatibilidad del departamento con Santiago, autorización del propietario y copropiedad. Identificar al vendedor, informar precio, entrega, stock y devoluciones. El alojamiento no resuelve esos requisitos.

## Conexiones, permisos y latencia

### ¿Quién tiene la IP pública de la tienda?
El dominio web responde desde la red distribuida de Cloudflare. El navegador pide datos a api.florerianeni.cl. El túnel saliente enlaza Cloudflare con el servidor. No hace falta exponer la IP de origen en el DNS de la tienda ni adquirir otra VM para el frontend.

### ¿Qué debe estar encendido?
Medusa, PostgreSQL, Redis, el proxy y el túnel para la operación dinámica. Pages mantiene el HTML y las imágenes publicadas. Si la API cae, la compilación normal no ofrece un catálogo vivo. Publicar la versión de emergencia con precios referenciales.

### ¿Qué puertos alcanza el público?
HTTPS 443 en Cloudflare y redirección desde HTTP 80. API en /store, /health y formatos públicos de /static. El panel completo pasa por Access con MFA y autenticación Medusa. No publicar 9000, 5432, 6379, 4321 ni VNC.

### ¿Qué circula dentro de la VM?
El túnel envía a Caddy 8080 para API y 8081 para panel. Caddy deriva a Medusa 9000. Medusa usa PostgreSQL 5432 y Redis 6379 en la red Docker local. La plantilla de producción no publica esos puertos en el host.

### ¿Qué salida a Internet hay que permitir?
Cloudflared usa 7844 UDP o TCP. HTTPS 443 para APIs, repositorios y actualizaciones. Resolver DNS por 53 y sincronizar reloj por el servicio horario autorizado, normalmente NTP 123 UDP. Validar cortafuegos del proveedor y del host, incluidos IPv6 y Docker.

### ¿Conviene cambiar el puerto SSH o abrir VNC?
Usar SSH con llave, sin root remoto, restringido por IP o red privada. Cambiar 22 reduce ruido. La restricción de acceso y el segundo factor son prioritarios. Guardar acceso de consola de rescate. Evitar escritorio VNC público y no exponer la base.

### ¿Tendré que abrir puertos en casa para el respaldo?
No. La Pi o laptop inicia SFTP hacia el acceso SSH autorizado en la VM. Si cambia tu IP, usar una ruta privada adecuada para la SpA o actualizar la lista de permitidos. El túnel web por sí solo no publica SFTP.

### ¿Debo pagar por cada API o puerto?
Los puertos no equivalen a cargos individuales en estos cálculos. Cuentan recursos, bytes, consultas a servicios de pago, almacenamiento y posibles IP o gateways. Vultr restringe, por ejemplo, salida SMTP por 25. Preferir un proveedor transaccional con API HTTPS.

### ¿Cloudflare aumenta la latencia?
Puede haber DNS, TLS, una verificación CORS y recorrido del nodo al origen. El HTML local al visitante puede mejorar y la base sigue junto a Medusa. Medir TTFB de región y productos y LCP móvil con caché fría y caliente en Chile. No hay una cifra real medida en SCL aún.

### ¿Se pueden poner cuentas de clientes ahora mismo?
El ensayo de login usó el servicio interno. El proxy público actual no habilita /auth. Para publicar cuentas, habilitar exclusivamente los endpoints de cliente necesarios, validar AUTH_CORS, limitación de intentos, cookies y restablecimiento. Mantener /auth/user y /admin privados.

## Tráfico, capacidad y costos

### ¿Cuántas personas visitarán la tienda?
Con 4,5 pedidos semanales, 50 % vía web, 3 % de conversión y 1,25 sesiones por persona se proyectan 75 sesiones y 60 visitantes por semana. El rango ilustrativo es de 18 a 135 visitantes. Se reemplazará con mediciones. Los seguidores de Instagram no representan Facebook ni WhatsApp.

### ¿Qué pasaría en San Valentín?
Con 150 pedidos históricos en el evento y los mismos supuestos, 2.500 sesiones en todo el período. Si el 2 % empieza en los quince minutos más intensos y cada visita dura tres minutos, habría diez sesiones activas en promedio en esa ventana. No es un máximo ni una predicción de compras simultáneas.

### ¿Cuántas consultas hace una apertura?
El ensayo de catálogo pidió temporada, reseñas, región y productos. Cincuenta aperturas en 900 segundos producen unas 0,22 lecturas iniciales por segundo en promedio. Faltan picos, carritos, bots y otras acciones. Medir cada ruta por separado.

### ¿Qué se midió de verdad?
400 aperturas iniciales locales, 1.600 solicitudes, sin fallos en esa muestra. A diez aperturas por tanda el p95 fue 112 ms. Proceso Medusa de hasta 458 MiB residentes. Sin red chilena, límites de 4 GB en un host de venta, pruebas de pagos ni ARM.

### ¿Las fotos gastan más que el bot?
Una vista estática de laboratorio transfirió unos 2,65 MB. Con 2.500 aperturas serían 6,625 GB en Pages. 450 avisos cortos a 10 kB por intercambio darían 4,5 MB. Fotos de /static no cacheadas sí pueden aumentar la salida de la VM.

### ¿Qué se cobra por subir y bajar?
Al bajar por SFTP salen bytes de la VM y entran en casa. Al restaurar se invierte el flujo. Cada proveedor contabiliza su extremo. La descarga de una imagen exportada sale del almacén de objetos. Revisar sus tarifas, transferencias entre regiones y saldo, incluso con Cloudflare delante.

### ¿Cabe una copia diaria sin pagar por más tráfico?
Treinta archivos de 0,5 GB suman 15 GB. Treinta de 5 GB suman 150 GB. Ambos caben por sí solos en 10 TB de Oracle o 3.072 GB del plan VC2 mensual consultado. Sumar tráfico de otros servicios y prorrateos. Retener 150 GB de archivos en objetos es un cargo diferente.

### ¿Cuánto demora recuperar un archivo grande?
A 100 Mbps de bajada, 20 Mbps de subida y 80 % de eficiencia, bajar 20 GB toma 33 min y subirlos unos 167. Un respaldo de medio GB subiría en poco más de cuatro minutos. El tiempo total añade crear la VM, verificar, cargar y conciliar.

### ¿Cuándo contratar más capacidad?
Revisar si CPU supera 70 % o RAM 80 % repetidamente durante 15 minutos, disco 70 %, p95 de API desde Chile 500 ms o errores 5xx 1 %. Primero perfilar consultas, colas, medios y conexiones. Si hay presión de memoria, subir a 6–8 GB. Son umbrales operativos propuestos.

### ¿Qué medir antes de la primera campaña?
Cuatro semanas de sesiones, canal, venta confirmada, rechazos por cupo y minutos punta. Ensayar dos veces el pico observado con escrituras ficticias durante 15 minutos. Probar dos compras por el último ramo, caída de Redis, notificación duplicada y recuperación sin cobrar dos veces.

## Pérdida de datos y recuperación

### ¿Qué pasa si acepto una noche fuera de línea?
Fijaría ocho horas para recuperar el servicio. La pérdida de datos es otra decisión. Una copia de anoche no contiene las compras de hoy. Para aceptar pedidos automáticos exigiría una copia externa continua probada con una meta inicial de quince minutos.

### ¿Se puede garantizar que nunca se pierda un pedido?
Un cron diario o una réplica asíncrona dejan una ventana de pérdida. Una garantía más exigente requiere que la confirmación espere una segunda persistencia independiente, control de escritores y pruebas de conmutación. También conservar un registro externo conciliable de pagos y pedidos manuales.

### ¿Guardo solo el usuario y su metadata?
Respaldar toda la base conserva relaciones entre identidades, operadores, clientes, credenciales, direcciones, carritos, productos, pedidos y stock. Un CSV parcial sirve para análisis. Evitar exportar credenciales a planillas o Telegram.

### ¿Cómo importo usuarios y verifico contraseñas?
Restaurar con pg_restore en PostgreSQL vacío y compatible, arrancar la misma versión de Medusa y probar un login sintético. No se necesita leer contraseñas. Reponer los secretos y proveedores de identidad que correspondan. El ensayo local recuperó el mismo acceso, metadatos y carrito.

### ¿Qué no está dentro del archivo cifrado?
Redis, SO, roles globales de PostgreSQL, DNS, secretos, archivos de otras ubicaciones, proveedores de pago, capas Docker y cuentas de terceros. Guardar configuración en bóveda separada y publicar artefactos privados reproducibles. Reconciliar tareas pendientes.

### ¿Cómo retiro la última copia manualmente?
Tras configurar SSH de solo lectura, ejecutar pnpm neni:backup desde la laptop. La VM debe haber generado un archivo cifrado. También es posible usar SCP indicando archivo y puerto conocidos. El comando preparado usa SFTP para reanudar y verificar.

### ¿Qué pasa si se corta Internet a mitad de la descarga?
La transferencia parcial queda separada. Al repetir con la misma versión, se reanuda y compara tamaño y SHA-256 antes de publicar el archivo final. Si ya hay una versión nueva se pide la última. Si falla la suma, se aparta la descarga y se investiga.

### ¿Sirve más una Raspberry Pi que la laptop?
Para retirar automáticamente prefiero Pi con SSD y temporizador. La laptop sirve si está encendida. La Pi necesita Bash, OpenSSH, util-linux y GNU coreutils. No requiere alojar la tienda ni tener la llave privada de descifrado.

### ¿Qué ocurre si se roba la Pi o la VM?
Mantener el receptor con cifrado de disco y copias age cifradas. Guardar dos llaves de recuperación offline separadas. Revocar acceso SSH, revisar logs, rotar secretos expuestos y restaurar desde un punto de confianza. El origen no debe poder borrar las versiones de casa.

### ¿Cuántas copias conservar?
Como inicio de laboratorio, siete en la VM, treinta externas y al menos una fuera de línea o protegida contra borrado. Ajustar a espacio, privacidad y obligaciones de conservación. Los scripts no ejecutan purgas. Probar política y alertas de antigüedad antes de automatizarla.

### ¿Es suficiente que el archivo tenga una suma correcta?
No. Una suma solo detecta diferencias. Probar descifrado, restauración en base nueva, login, carrito, fotos, conteos, pedido, stock y conciliación. En el último ensayo se recuperó una orden ficticia de $52.000 CLP con su cliente, entrega y línea de dos unidades. Falta el circuito de pago y devolución.

### ¿Debo borrar la VM si se cae?
Primero aislar el fallo entre DNS, túnel, proceso, memoria, disco y proveedor. Preservar el volumen y la última copia. Reiniciar solo lo necesario. Si hay daño grave o compromiso, montar un destino limpio y aislar el anterior. Mantener un único escritor.

## Discos, imágenes y migración

### ¿Puedo eliminar y crear otra A1 con los mismos recursos?
Sí, sujeto a capacidad, límites simultáneos y horas restantes. Terminar libera cómputo. No devuelve horas ni reserva espacio en Santiago. Revisar las casillas de preservación de discos, IP, claves, red, región e identificadores. Una alternativa de pago debe estar preparada.

### ¿Tengo que eliminar la VM para reiniciarla?
No. El reinicio mantiene la instancia. Detener mediante el panel y terminar son acciones distintas. Los discos conservados cuentan para cuotas aunque el cómputo esté apagado. Confirmar el estado del proveedor si se apaga desde el SO.

### ¿Para qué sirve un volumen de arranque conservado?
En OCI permite crear una instancia compatible o adjuntarlo como disco de datos para rescatar archivos. Si hay un backup de volumen, primero restaurarlo a un volumen nuevo. Una captura en caliente se parece a una interrupción de energía.

### ¿Puedo descargar y volver a desplegar QCOW2 en Oracle?
OCI documenta exportación e importación de imágenes personalizadas compatibles por Object Storage. Para retornar a OCI elegiría .oci, que incluye QCOW2 y metadatos de imagen. Confirmar límites, imagen base, plan y permisos de la cuenta antes de depender de ello.

### ¿Qué contiene una imagen completa del sistema?
El contenido del disco de arranque en esa fecha, con configuración y posibles secretos. Guardar aparte otros volúmenes, estado de servicios externos, IAM, red, DNS y claves. La captura requiere una ventana de mantenimiento y custodia equivalente a la del servidor.

### ¿Un disco ARM funcionará en un servidor Intel o AMD?
Cambiar el formato no traduce instrucciones del procesador. Preparar un build de Medusa por arquitectura y restaurar el dump lógico y fotos. Para ARM validar drivers paravirtualizados, firmware, DHCP y arranque antes de depender de la imagen.

### ¿Qué se probó con QEMU?
Se convirtió y comparó una imagen CirrOS x86-64 y se arrancó una copia con red aislada hasta el login en 57,56 s. Falta importar una imagen de Neni en OCI ARM. La prueba de datos de Medusa fue independiente.

### ¿Y si el proveedor solo ofrece instantáneas propias?
En Vultr el snapshot permite crear una VM de disco igual o mayor. Los pasos de ISO no demuestran importación o descarga de QCOW2. No cuento con esa portabilidad en Vultr ni EcoHosting. La copia de PostgreSQL y archivos permite instalar Linux desde cero.

### ¿Puedo subir el QCOW2 a Cloudflare y arrancarlo?
Pages sirve archivos estáticos y Tunnel conecta servicios. R2 puede almacenar objetos privados. Ninguno de esos tres productos inicia una VM desde el archivo. Se necesita un servicio de cómputo compatible o un hipervisor local.

### ¿Cuándo sé que la migración terminó?
Tras validar salud, cuentas, catálogo, fotos, pagos y último pedido, reenrutar el túnel con el origen antiguo aislado. Revisar errores y conciliación, hacer un respaldo nuevo y probarlo. Retirar recursos antiguos solo cuando exista una vuelta atrás segura.

## Telegram, agentes y evolución

### ¿Puede Telegram recordar un ramo dentro de veinte días?
Sí. Registrar entrega, zona America/Santiago y avisos previstos en PostgreSQL. Un worker local buscaría pendientes por índice y enviaría por HTTPS cuando corresponda. Guardar lo vencido para recuperarse tras una caída y cancelar recordatorios de órdenes anuladas. Es una propuesta pendiente.

### ¿Hay que consultar Internet 43.200 veces al mes?
Un proceso por minuto en 30 días puede hacer 43.200 consultas locales a PostgreSQL. Telegram solo recibe avisos si es de salida. Recibir comandos con webhook o long polling sí añade conexiones. No hacen falta llamadas a un modelo de IA para recordar fechas.

### ¿Cómo se le envía al número de Neni?
El operador debe iniciar el bot o agregarlo a un grupo privado autorizado. Se usa chat_id. Telegram no envía al número de WhatsApp. Mandar folio, fecha y enlace al panel privado, sin teléfono, domicilio, dedicatoria ni datos de tarjeta.

### ¿Cómo evito avisos duplicados y qué pasa si falla Telegram?
Registrar una salida transaccional única por pedido, versión de entrega y evento. Reintentar con espera creciente y respetar retry_after. Distinguir entrega incierta y fallo definitivo. Un timeout después del envío puede producir duplicados. Mantener bandeja de revisión y no bloquear la compra.

### ¿Puedo agregar integraciones sin abrir cada vez otro puerto?
Para API saliente usar HTTPS. Para eventos entrantes declarar una ruta específica, autenticación según proveedor, caducidad, control de tamaño y deduplicación. El proxy actual no publica webhooks generales. No exponer el panel ni secretos en Astro.

### ¿Cabe un modelo NVIDIA en Oracle A1?
Como referencia, Nemotron 3 Nano 30B-A3B tiene unos 30 mil millones de parámetros totales. A 4 bits son unos 15 GB decimales teóricos solo en pesos, más caché y ejecución. Los parámetros activos no son toda la memoria. La A1 de 12 GB sin GPU no es un destino razonable para ese modelo.

### ¿Instalo Codex en el servidor de ventas?
Preferiría el entorno de desarrollo aislado con permisos limitados, sin acceso a datos reales, SSH productivo ni secretos de pago. Codex CLI es un cliente, el acceso al modelo depende de la suscripción o API. Instalarlo no convierte la CPU en inferencia gratuita.

### ¿Cómo incorporar IA sin afectar los pedidos?
Separar el worker, limitar memoria, CPU, gastos y tiempo de espera. Procesar una cola con datos mínimos y aprobación antes de tocar inventario. Comparar modelos pequeños en un equipo aparte con datos ficticios, medir tiempo, consumo y licencia. La compra debe continuar si falla la IA.

### ¿Cuál es la siguiente inversión si crece la tienda?
Primero recuperación fuera del host y observabilidad. Luego ampliar memoria, mover fotos a objetos o separar el worker según las mediciones. Cuando el riesgo lo justifique, elegir PostgreSQL administrado con recuperación temporal y réplica. Varias API exigen sesiones, límites y bloqueos compartidos.

### ¿Qué servicio vigila al propio servidor?
Un monitor ajeno a la VM debe observar salud de API, catálogo sintético, edad de la copia externa y errores de entrega. Enviar alerta por un canal independiente. Un bot que se ejecuta únicamente en la VM no puede avisar que esa VM desapareció.
