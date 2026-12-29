# Cómo publicar y recuperar Florería Neni en Chile

Para el alta de OCI, los contenedores de la tienda y el resumen privado diario sigue [Oracle, Docker y Telegram](ORACLE_TELEGRAM_NENI.md). Si activaste el bot usa `sudo infra/prod/neni` en lugar de la función `neni_prod` de esta guía para que se monte su archivo de secreto.

**Desarrollo, 28 de diciembre de 2026.** Dominio previsto `florerianeni.cl`. No se ha hecho ninguna compra, cambio de DNS, publicación o activación de cobros con esta revisión. [Precios, fuentes, pruebas y decisión](HOSTING_NENI.md) · [Bloqueos comerciales](../AUDITORIA.md).

## 1. Publicar una vitrina sin VM

Esta es la opción de contingencia o de atención manual. Para ensayar Medusa en Oracle con Pages, seguir la sección 2. El taller edita los productos en su Medusa local y genera una carpeta que funciona con la laptop apagada. El servicio web no guarda solicitudes de compra. La persona confirma el pedido con Neni por WhatsApp.

1. Sigue la sección de inicio local del [README](../README.md). Con PostgreSQL, Redis y catálogo inicializados, inicia `pnpm neni:dev` una sola vez. Si Medusa ya está en 9000 no levantes una segunda instancia. La clave publicable y la URL de la API en `apps/storefront/.env` deben corresponder al taller.
2. En otra terminal, desde la raíz, genera y previsualiza el resultado.

```bash
pnpm neni:vitrina
python3 -m http.server 4173 --bind 127.0.0.1 --directory apps/storefront/dist-vitrina
```

3. Visita `http://127.0.0.1:4173`. Comprueba precios CLP, ramos, fecha, fotos, contacto y texto de entrega. El buscador y la galería funcionan sin Medusa una vez generados. Los enlaces a WhatsApp abren un borrador. El panel, carritos, reseñas dinámicas e Instagram automático quedan fuera. Las rutas de checkout y opinión vuelven a la colección.
4. La exportación usa los publicados, precio de la primera variante y exclusiones de `temporada` en el origen al compilar. En desarrollo la simulación puede ocultar ramos, y en producción esta ruta aún devuelve una lista vacía. **Revisar la lista manualmente**. Para quitar artículos de esta edición usa por ejemplo `NENI_OCULTAR=borgona,pink-neni pnpm neni:vitrina`. Si hay más de 100 productos, falta precio CLP, imagen local o un identificador no existe, corregir la fuente antes de subir. Para medios nuevos usa rutas locales públicas en `apps/storefront/public/images/products/` con extensión de imagen admitida y URL `/images/products/...` en el producto. La versión sin VM rechaza archivos de la laptop bajo `/static` y enlaces externos. La tienda dinámica admite cargas de Medusa.
5. Tras revisar los requisitos comerciales, en Cloudflare abre Workers & Pages, crea un proyecto **Pages** por [carga directa](https://developers.cloudflare.com/pages/get-started/direct-upload/) y sube únicamente el contenido de `apps/storefront/dist-vitrina`. La raíz debe tener `index.html`. Nunca subir el repositorio, las carpetas de Medusa, credenciales ni `.env`. Si falla el build conserva el despliegue anterior. El modo de carga directa condiciona la futura integración Git de ese proyecto. Se puede automatizar la carga con Wrangler o crear otro proyecto y asociarle el dominio.
6. Prueba primero la URL asignada, sin envíos reales. Asocia [el dominio personalizado](https://developers.cloudflare.com/pages/configuration/custom-domains/) desde Pages. Configura el dominio raíz y `www` con una sola versión canónica. Antes de delegar DNS desde NIC, exporta la zona, verifica MX, TXT, SPF, DKIM, DMARC y DNSSEC. No borres registros de correo. Confirma HTTPS y evita redirecciones circulares.
7. Por cada cambio, reconstruir, comparar y volver a publicar. Guardar la última carpeta válida con fecha y revisión. Si hay un error volver a esa versión en Pages. Pausar anuncios para productos agotados. No activar despliegue automático de la salida normal `dist` encima de la vitrina.

## 2. Entorno de pruebas de la tienda completa

**Solo después de decidir pagar o conseguir capacidad de laboratorio.** La tienda completa usa otro build. Su panel es privado. La parte web, las llamadas de la tienda y el panel son tres orígenes distintos.

| Conexión | Recorrido previsto |
|---|---|
| Público | HTTPS 443 a Pages en `florerianeni.cl`. HTTP redirige a HTTPS en Cloudflare |
| Catálogo dinámico | HTTPS a `api.florerianeni.cl` → Tunnel → `http://caddy:8080` → Medusa 9000. Solo `/store/*`, `/health` e imágenes públicas permitidas |
| Administración | HTTPS a `panel.florerianeni.cl/app` → Access para **todo el hostname** → Tunnel → `http://caddy:8081` → Medusa. Incluye `/admin`, `/auth` y recursos |
| Datos | PostgreSQL 5432 y Redis 6379 en red Docker interna. Ningún puerto publicado |
| Operación | SSH con llaves desde IP de administración o VPN autorizada para la SpA. VNC cerrado. Sin puertos web entrantes en la VM. Los puertos locales 4321, 5433 y 6380 son para desarrollo |

### Preparar la VM y la imagen

Usar Linux LTS actualizado, usuario sin privilegios con sudo, MFA en proveedor, GitHub, NIC y Cloudflare, y guardar códigos de recuperación fuera de línea. Probar una segunda sesión con llave y consola de rescate antes de deshabilitar contraseñas y login root. Cambiar el puerto SSH reduce ruido de bots. Si lo cambias, abre primero el nuevo solo para la IP autorizada, ajusta sshd, valida `sshd -t`, prueba con `ssh -p PUERTO usuario@host` y después retira el anterior. Evitar acceso permanente de terceros al socket Docker, que permite controlar la VM.

El script opcional `scripts/neni-prod-harden-ubuntu.sh` modifica swap, parches, UFW, Fail2ban y cron. Antes de usarlo define `NENI_SSH_FROM` con tu IP o red de administración y `NENI_SSH_PORT` con el puerto de escucha real. Revisa reglas anteriores en VM y proveedor. No elimina aperturas previas. Verifica SSH desde otra sesión. La tarea diaria instalada es un respaldo local de PostgreSQL con retención de unos 14 días. No cubre fotos ni pérdida de VM. [Docker puede saltarse UFW](https://docs.docker.com/engine/network/packet-filtering-firewalls/), por eso la plantilla productiva no publica puertos.

Construir para la arquitectura del destino fuera de la VM pequeña. Por ejemplo, desde un equipo de compilación compatible, con Docker y Buildx, para x86-64. Cambiar a `linux/arm64` para A1 y probar la imagen y dependencias en ARM antes de usarla. El paso de transferencia es por un canal privado. No subir imágenes con datos o secretos.

```bash
docker buildx build --load --platform linux/amd64 -f infra/prod/Dockerfile.backend -t prod-medusa:latest .
docker image save prod-medusa:latest | gzip > /tmp/neni-medusa.tar.gz
sha256sum /tmp/neni-medusa.tar.gz
```

Conservar copia etiquetada con el SHA de Git y el identificador de imagen anterior. En la VM, comprobar la suma y cargar con `docker image load -i /ruta/neni-medusa.tar.gz`. En ambos equipos, mantener actualizado Node 22 compatible y revisar parches, licencias y vulnerabilidades de todas las imágenes. Usar versiones o digests validados para cada liberación.

### Inicializar una base nueva

Desde la raíz de la misma revisión, una sola vez y sin reemplazar configuraciones existentes.

```bash
umask 077
cp -n infra/prod/.env.example infra/prod/.env.prod
chmod 600 infra/prod/.env.prod
# Ejecutar por separado por cada secreto y guardar en un gestor seguro
openssl rand -hex 32
```

Completar `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET` y `COOKIE_SECRET` con cuatro valores diferentes. Usar nombres de dominio sin protocolo y confirmar que API y panel son diferentes. Para staging adaptar **los tres** y los dominios de las pruebas. La conexión PostgreSQL con `ssl_mode=disable` es solo para el puente privado en el mismo host. Para una base externa usar TLS con verificación. Las fotos administradas se guardan en el volumen `neni_media_prod` y solo deben contener imágenes públicas. No guardar documentación ni adjuntos privados en el proveedor local. Revisar permisos del usuario node del contenedor y que cada subida aparezca desde la tienda.

```bash
neni_prod() {
  docker compose -p prod --env-file infra/prod/.env.prod -f infra/prod/compose.prod.yaml "$@"
}
neni_prod --profile tunnel config --quiet
neni_prod up -d --wait postgres redis
neni_prod run --rm --no-deps medusa medusa db:migrate
neni_prod run --rm --no-deps medusa medusa exec ./src/scripts/prepare-search-indexes.js
neni_prod run --rm --no-deps medusa medusa exec ./src/scripts/seed-catalogo-neni.js
neni_prod up -d --no-build --wait medusa caddy
neni_prod exec medusa curl -fsS http://127.0.0.1:9000/health
neni_prod ps
```

El contenedor trabaja en `.medusa/server` compilado, por eso usa los archivos JS. Guardar la clave **publicable** generada para el canal de la tienda. Si ya existía, obtenerla en el panel. No reutilizar credenciales ni claves de desarrollo. No ejecutar datos ficticios de laboratorio ni resembrar al actualizar. Crear la primera invitación solo para un correo aprobado con `neni_prod exec medusa medusa user --invite -e CORREO_AUTORIZADO` desde una consola privada. El enlace o token es confidencial. Usar el host del panel para aceptar y verificar que no haya credenciales por defecto.

### Conectar sin abrir la VM al público

1. Crear primero la [aplicación Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/) para `panel.florerianeni.cl` completo. Permitir solo cuentas explícitas del taller con MFA en el proveedor de identidad, sin bypass. No crear el hostname de panel hasta verificar la política. Activar validación del token de Access en el conector si está disponible. No usar el mismo origen para panel y tienda.
2. Configurar un [túnel administrado](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/). Autorizar [salida 7844 TCP y UDP](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/tunnel-with-firewall/), DNS, HTTPS para actualizaciones y servicios requeridos. El conector usa [token desde archivo](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/run-parameters/). Instalar el token fuera del repositorio en `/etc/neni/tunnel-token`, directorio de root 0700, archivo legible únicamente para root y el UID del conector 65532 en Docker convencional. Adaptar UID/GID si se usa rootless. No escribirlo en historial, registro o argumentos. Rotar si se expone.
3. Publicar las dos rutas de la tabla con sus puertos distintos y conservando el Host. Sin registros directos a la IP de origen. Rechazar rutas sin coincidencia. Iniciar `neni_prod --profile tunnel up -d --no-build tunnel`. Verificar HTTPS y desactivar caché de API, autenticación, panel, carritos y tokens. Usar caché larga solo para archivos versionados. Apple, Android y escritorio deben poder ver las fotos.
4. Verificar que `/app`, `/admin/products` y `/auth/user/emailpass` en **api** devuelvan 404. El panel debe pedir Access incluso para la API administrativa y después autenticación de Medusa. Confirmar que Caddy solo recibe tráfico del conector. Caddy reemplaza la IP enviada por el visitante por [CF-Connecting-IP](https://developers.cloudflare.com/fundamentals/reference/http-headers/). Si se cambia de proxy, revisar antes la confianza. Verificar dos IP reales distintas y límites por usuario. No registrar datos de dedicatorias, carritos, cookies ni tokens en la analítica.
5. Para el storefront **dinámico** compilar desde la raíz con `PUBLIC_MEDUSA_BACKEND_URL=https://api.florerianeni.cl` y `PUBLIC_MEDUSA_PUBLISHABLE_KEY` del canal correcto. Ejecutar `pnpm --filter @neni/storefront build` sin `NENI_VITRINA`. Subir `apps/storefront/dist` a un proyecto de prueba independiente. Si cambia el origen público del sitio, actualizar STORE_CORS y volver a crear Medusa. No añadir comodines de previews.
6. Probar cierres de sesión, invitaciones, subida de fotos, CORS, región CLP, rendimiento y recuperación. Hoy guardar el checkout guarda preferencias, sin completar la orden. Mantener el sitio dinámico de pruebas restringido y los pagos bloqueados hasta cerrar reservas, cupos, despachos, pasarela, DTE y privacidad.

## 3. Respaldar, descargar y recuperar

**[Procedimiento completo de recuperación, Pi, SFTP, cron, imágenes y pruebas](RECUPERACION_NENI.md).** Separaría la imagen de la VM y la copia portable de datos. Una instantánea desde el panel del proveedor sirve antes de cambios grandes. La exportación de una VM completa depende del proveedor, el formato y el plan. Confirmar precio y posibilidad de descarga. Para poder salir incluso sin exportar la VM se necesitan repositorio y revisión, imagen de aplicación, configuración y secretos en bóveda aparte, PostgreSQL, fotos y DNS. Las imágenes de catálogo versionadas ya van en el repositorio. Los trabajos pendientes de Redis requieren drenaje y conciliación independiente.

### Copia cifrada con age

1. En el **equipo de recuperación**, con age instalado, ejecutar una vez `age-keygen -o neni-privada.txt` y `age-keygen -y neni-privada.txt > destinatarios.txt` fuera de Git. Conservar dos copias protegidas de la identidad privada separadas del servidor. Solo el archivo público de destinatarios va a la VM.
2. En la VM instalar age, Docker, tar, util-linux (flock) y utilidades GNU. Configurar rclone si se va a usar almacenamiento externo. Usar un directorio protegido con disco cifrado y espacio para temporales. En lo posible pausar escrituras, subidas y borrados durante la copia. El dump de PostgreSQL es consistente, pero no forma una transacción conjunta con los archivos.
3. Desde el repositorio, con acceso a Docker, elegir copia manual o remota.

```bash
bash scripts/neni-backup.sh /var/backups/neni /etc/neni/destinatarios.txt
# Para enviar además a un destino PRIVADO ya configurado en rclone
NENI_BACKUP_REMOTE=externo:neni-privado/diarios bash scripts/neni-backup.sh /var/backups/neni /etc/neni/destinatarios.txt
```

4. El comando imprime la ruta del `.tar.age`. Para descarga manual, desde la laptop usa `scp -P PUERTO usuario@host:/var/backups/neni/ARCHIVO.tar.age .` con acceso al archivo cifrado. En una máquina de recuperación aislada, con Docker, age y OpenSSL, probar la copia descargada.

```bash
bash scripts/neni-restore-test.sh ARCHIVO.tar.age /ruta/neni-privada.txt
```

El ensayo verifica integridad, extrae fotos y ejecuta pg_restore completo contra un PostgreSQL 15 nuevo sin red. Cuenta productos, pedidos, clientes, identidades, carritos y operadores, luego elimina el contenedor desechable y los temporales. No sustituye una restauración del servicio completo. Para recuperar de verdad usar una máquina limpia, con escrituras y notificaciones detenidas, verificar los archivos y restaurar **en volúmenes nuevos**, nunca encima de la única copia.

```bash
# Solo en el equipo aislado de recuperación, usando un directorio vacío fuera de Git
set -euo pipefail
umask 077
age -d -i /ruta/neni-privada.txt ARCHIVO.tar.age | tar -C /ruta/recuperacion -xf -
(cd /ruta/recuperacion && sha256sum -c SHA256SUMS)
# En el nuevo host, con los archivos validados y la misma versión de la imagen
neni_prod up -d --wait postgres redis
neni_prod exec -T postgres sh -ec 'exec pg_restore --no-owner --no-acl --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < /ruta/recuperacion/db.dump
neni_prod run --rm --no-deps -T medusa tar --no-same-owner -xf - -C static < /ruta/recuperacion/media.tar
# Solo con integraciones y conexiones externas aisladas hasta conciliar
neni_prod up -d --no-build --wait medusa caddy
neni_prod exec medusa curl -fsS http://127.0.0.1:9000/health
```

Antes de reabrir, validar conteos también con el libro de pedidos, revisar precios y fotos, cuentas, inventario, colas y conciliación con pagos externos. No reintentar cobros a ciegas. Cambiar la ruta del túnel solo después de verificar la instancia aislada. El sitio de emergencia es la última vitrina de Pages. Si falla un cambio, volver a esa vitrina y restaurar la imagen compatible con el esquema de datos. No usar `docker compose down -v` en producción.

### Operación a programar antes de aceptar pedidos automáticos

- Configurar copia externa cifrada diaria, alerta por fallo y ausencia de un objeto nuevo, descarga periódica y política de retención. Ejemplo de cron en una cuenta de servicio con rutas absolutas y rclone ya configurado. La ruta del proyecto se adapta a la instalación.
  ```cron
  20 3 * * * NENI_BACKUP_REMOTE=externo:neni-privado/diarios /bin/bash /opt/neni/scripts/neni-backup.sh /var/backups/neni /etc/neni/destinatarios.txt
  ```
- Programar retención local y externa por separado. El script cifrado no borra copias anteriores. Punto de partida de 7 locales y 30 externas, restringir borrado y habilitar retención protegida en destino. Vigilar disco, antigüedad, tamaño y costo. Recuperación mensual completa, antes de campañas y tras cambios de versión. Dos copias semanales del proveedor no bastan.
- Objetivo de recuperación en una noche (8 horas). En laboratorio se admite un día de datos si la extracción diaria funciona. Para pedidos reales, implementar y probar recuperación a un punto en el tiempo con copia física base y WAL externos. Objetivo de pérdida máxima de 15 minutos. Si el requisito es cero, se necesita persistencia síncrona independiente antes de confirmar.
- Antes de cada campaña verificar vencimientos de dominio, TLS, espacio, alertas externas de disponibilidad, tiempos, 5xx, restricciones de API, límites del proveedor y canal manual de WhatsApp. Documentar responsables de pausa de anuncios, atención, inventario y recuperación.

**Alcance probado.** Se validaron el perfil Compose, la configuración de Caddy con origen de prueba y la generación de vitrina. [Resultados del ensayo de Medusa, SFTP y QEMU](RECUPERACION_NENI.md#evidencia-de-laboratorio). Faltan el build final por arquitectura, el circuito de checkout y reembolso, identidad externa, túnel, DNS, mediciones desde Chile y restauración en una segunda VM. No hay servicios externos ni cron activados.
