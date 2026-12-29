# Oracle, Docker y Telegram para Neni · rama v3.1

## Decisión y costos

Para el piloto en Chile usaría **una VM Ubuntu ARM64 en Santiago**, con Medusa, PostgreSQL, Redis y la tienda estática de Astro. Docker Compose levanta los procesos y Cloudflare Tunnel da entrada HTTPS sin exponer puertos de aplicación. El frontend también se puede publicar solo en Pages. Es útil tener allí una [vitrina de emergencia](HOSTING_NENI.md) que funcione sin Medusa. La tienda dinámica necesita el backend para consultar precios, carrito y entrega.

| Recurso | Presupuesto del piloto | Qué comprobar |
|---|---|---|
| VM.Standard.A1.Flex | US$0 dentro de Always Free | 2 OCPU y 12 GB durante 744 h consumen 1.488 OCPU-h y 8.928 GB-h. Límites publicados de 1.500 y 9.000 por cuenta y mes. |
| Disco | 60 GB de arranque | Sumar todos los discos de arranque y volúmenes, incluso de máquinas borradas. Límite gratuito publicado de 200 GB combinados en región principal. |
| Telegram | Sin suscripción adicional para el resumen normal | Un chat privado, un envío diario. Sin difusión pagada ni infraestructura de webhook. |
| Cloudflare | Usar modalidades gratuitas de DNS, Tunnel y Access si se ajustan a la cuenta | Consultar condiciones vigentes y usuarios autorizados. El dominio ya comprado se renueva aparte. |

Estos montos dependen de la cuota y capacidad de la cuenta. Revisar [límites oficiales](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) y el estimador antes de crear recursos. Una promoción temporal o créditos de prueba no aseguran gratuidad permanente. Una alerta presupuestaria **no detiene consumo**. No pasar a pago por uso sin decidirlo expresamente. El nivel gratuito puede recuperar una VM con siete días de uso bajo los criterios de CPU p95, red y, en A1, memoria, todos bajo 20 %. El bot sirve al taller, sin generar carga artificial ni garantizar permanencia. Si no hay cupo, conservar la vitrina y probar la recuperación descrita en [Recuperación](RECUPERACION_NENI.md). Destruir la instancia no reserva capacidad para recrearla.

## 1. Cuenta y VM

1. Abre [Oracle Cloud Free Tier Chile](https://www.oracle.com/cl/cloud/free/) y [el registro oficial](https://signup.cloud.oracle.com/). Escribe el correo que controlas en el campo de correo electrónico y verifica el enlace recibido. Confirma la ortografía primero. El correo dictado ahora fue **florenianeni@gmail.com** y el contacto visible de la tienda es **florerianeni@gmail.com**. Son dos direcciones distintas. No hace falta cambiar el correo público de Neni para registrar OCI.
2. Elige Chile y la modalidad que corresponda al titular. Completa verificación telefónica, identidad y medio de verificación que solicite Oracle. No compartas códigos, tarjeta ni contraseña. Elige un nombre de cuenta disponible, guarda ese nombre y activa MFA. [Ayuda para registro](https://docs.oracle.com/en-us/iaas/Content/GSG/Tasks/signingup.htm).
3. Si está disponible, fija **Chile Central (Santiago), sa-santiago-1** como región principal antes de confirmar. No se cambia después con el selector de regiones. En la [consola](https://cloud.oracle.com/) usa el nombre de cuenta de OCI, tu dominio de identidad y el correo verificado. Crea el compartimento `neni-piloto` y un presupuesto con alertas. Usa una cuenta con privilegios limitados para operar.
4. En tu laptop Linux genera una llave solo para esta VM, con frase de paso. Guarda la privada fuera de Git. Si el nombre existe, usa otro.

```bash
ssh-keygen -t ed25519 -a 64 -f ~/.ssh/neni-oci -C neni-oci
cat ~/.ssh/neni-oci.pub
```

5. En **Networking → Virtual Cloud Networks** crea una VCN con subred pública, puerta de enlace de internet y ruta `0.0.0.0/0` a esa puerta. Revisa el costo de los recursos adicionales del asistente antes de aceptar. Para esta instalación basta la subred pública. En listas de seguridad y grupos de red revisa **todas** las reglas efectivas. Permite SSH TCP 22 desde tu IP pública con `/32`. Retira cualquier regla SSH mundial tras verificar el acceso alternativo. No abras 4321, 9000, 5432, 6379, 8080–8082, VNC, 80 ni 443 de entrada. Permite DNS, sincronización de hora, actualizaciones, Git y HTTPS salientes, y TCP y UDP 7844 para el túnel. Para clonar por SSH también se requiere salida TCP 22 o usar GitHub por HTTPS.
6. En **Compute → Instances → Create instance** elige el compartimento, Ubuntu Server 24.04 LTS aarch64 compatible, forma Ampere A1 Flex, 2 OCPU, 12 GB, disco de 60 GB, subred pública e IPv4 pública para SSH. Sube únicamente la llave `.pub`. Verifica «Always Free eligible» y el importe estimado, incluidas red y copias. Si aparecen cargos sin explicar, no confirmes. Espera `Running` y copia la IP. [Guía de creación de OCI](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/launchinginstance.htm).
7. Desde tu laptop conecta y compara la huella del host por consola confiable antes de aceptarla.

```bash
read -r -p "IPv4 de la VM: " IP_NENI
ssh -i ~/.ssh/neni-oci -o IdentitiesOnly=yes "ubuntu@$IP_NENI"
```

## 2. Instalar Docker y clonar

Desde ahora los comandos son para la VM. Usa una Ubuntu nueva y conserva una segunda sesión SSH antes de tocar reglas. La instalación sigue la [guía oficial de Docker](https://docs.docker.com/engine/install/ubuntu/). Si cambias de arquitectura revisa las imágenes.

```bash
uname -m
free -h
df -h /
sudo apt-get update
sudo apt-get install -y ca-certificates curl git openssl age jq
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
printf 'Types: deb\nURIs: https://download.docker.com/linux/ubuntu\nSuites: %s\nComponents: stable\nArchitectures: %s\nSigned-By: /etc/apt/keyrings/docker.asc\n' \
  "$VERSION_CODENAME" "$(dpkg --print-architecture)" | sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker compose version
sudo docker run --rm hello-world
git clone --branch v3.1 --single-branch https://github.com/NicoGitSoft/FloreriaNeni.git
cd FloreriaNeni
git status -sb
git rev-parse HEAD
```

Si GitHub solicita autenticación, usa un token de solo lectura de contenidos al pedir la contraseña, sin pegarlo en la URL. También puedes usar una deploy key de solo lectura distinta a la llave de la VM. Comprueba el SHA con el publicado. Todos los pasos siguientes parten de la raíz del repositorio. No uses `pnpm neni:setup` ni servidores `dev` en la VM pública.

## 3. Configurar e iniciar una base nueva

En un servidor que ya tiene datos, pasa a la sección de actualización. Nunca regeneres claves para intentar recuperar un volumen existente. El asistente local crea cuatro secretos hexadecimales distintos en `infra/prod/.env.prod` con permiso 600. Si existe, lo conserva. Guarda una copia protegida fuera de la máquina.

```bash
infra/prod/preparar-env
nano infra/prod/.env.prod
sudo infra/prod/neni --profile tienda --profile tunnel config --quiet
sudo infra/prod/neni build --pull medusa
sudo infra/prod/neni up -d --wait postgres redis
sudo infra/prod/neni run --rm --no-deps medusa medusa db:migrate
sudo infra/prod/neni run --rm --no-deps medusa medusa exec ./src/scripts/prepare-search-indexes.js
sudo infra/prod/neni run --rm --no-deps medusa medusa exec ./src/scripts/seed-catalogo-neni.js
sudo infra/prod/neni run --rm --no-deps medusa medusa exec ./src/scripts/verify-neni-bootstrap.js
```

En el editor anterior confirma `STORE_DOMAIN=florerianeni.cl`, `API_DOMAIN=api.florerianeni.cl` y `ADMIN_DOMAIN=panel.florerianeni.cl`, o los tres nombres de un entorno de prueba. Déjalos sin protocolo. Mantén la medición y los envíos desactivados. La semilla prepara el catálogo de referencia, sin simular compras. La verificación de 17 productos solo corresponde a esa carga inicial. No ejecutes los scripts de ensayo en este servidor.

Copia de la salida de la semilla solo `PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_…` y pégala en la línea correspondiente de `infra/prod/.env.prod`, sin duplicarla. Esta clave identifica el canal **Neni Web**. No sirve una clave de administrador. Si ya existe, consulta las claves publicables en el panel. En la VM se compila de forma nativa para ARM64. No copies `node_modules` de una laptop x86.

```bash
nano infra/prod/.env.prod
sudo infra/prod/neni --profile tienda build --pull tienda
sudo infra/prod/neni --profile tienda up -d --no-build --wait medusa caddy tienda
sudo infra/prod/neni --profile tienda ps
sudo infra/prod/neni exec -T medusa curl -fsS http://127.0.0.1:9000/health
sudo infra/prod/neni --profile tienda exec -T tienda wget -Y off -qO /dev/null http://127.0.0.1:8082/
sudo infra/prod/neni exec -T caddy wget -Y off -qO- --header='Host: api.florerianeni.cl' http://127.0.0.1:8080/health
sudo docker stats --no-stream
```

Revisa los nombres si cambiaste dominios. La aplicación se ejecuta en Docker. Todavía no hay túnel ni exposición pública. Si una compilación agota RAM o disco detén el proceso y revisa `free -h`, `df -h` y `sudo docker system df`. Puedes compilar en otro host para `linux/arm64` y transferir imágenes según la [guía de producción](PRODUCTION_CHILE_GUIDE.md). No borres volúmenes para liberar espacio.

## 4. Proteger el panel y conectar Cloudflare

Usa el dominio ya comprado. Antes de cambiar DNS conserva registros de correo y verifica la zona en tu cuenta. Si ya está publicado, prueba los pasos en subdominios independientes primero.

1. Configura [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/) para todo `panel.florerianeni.cl`, incluidos `/auth`, `/admin` y `/app`. Permite solo las identidades autorizadas, MFA y denegación predeterminada. Sin bypass. El panel mantiene además su sesión de Medusa.
2. Crea un [túnel administrado](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/) en la cuenta de Cloudflare. Selecciona el conector Docker. Guarda únicamente el token del túnel mediante la función siguiente. No ejecutes un segundo conector independiente ni pegues el comando con token en el historial.

```bash
sudo install -d -m 700 /etc/neni
guardar_secreto_neni() {
  local valor
  sudo -v || return 1
  read -rs -p "Secreto: " valor
  printf '\n'
  test -n "$valor" || return 1
  printf '%s' "$valor" | sudo install -o "$1" -g "$1" -m 400 /dev/stdin "$2"
}
guardar_secreto_neni 65532 /etc/neni/tunnel-token
```

La función asume Docker estándar sin remapeo de usuarios. `cloudflared` usa UID 65532 y `node` usa 1000. Comprueba permisos con la versión escogida antes de cambiar propietarios. El secreto de Telegram es otro archivo completamente distinto.

3. Crea estas rutas de aplicación del túnel con el nombre de host original. Hazlo solo cuando quieras publicar. Sin un registro A directo a la VM.

| Nombre público | Servicio HTTP interno | Qué debe responder |
|---|---|---|
| `api.florerianeni.cl` | `http://caddy:8080` | Solo salud, tienda y fotos públicas. El panel devuelve 404. |
| `panel.florerianeni.cl` | `http://caddy:8081` | Access primero y después Medusa. |
| `florerianeni.cl` y `www.florerianeni.cl` | `http://tienda:8082` | Solo si elegiste la tienda en la VM. |

Si prefieres Pages, deja las dos últimas direcciones en Pages y omite el servicio `tienda`. Para cada nombre elige un solo destino. Nunca almacenes en caché `/store/*`, `/auth/*` ni `/admin/*`. Deja una regla final 404. Caddy y el túnel no publican puertos en la VM.

```bash
sudo infra/prod/neni --profile tunnel --profile tienda up -d --no-build tunnel
sudo infra/prod/neni --profile tunnel --profile tienda ps
curl -fsS https://api.florerianeni.cl/health
curl -sS -o /dev/null -w '%{http_code}\n' https://api.florerianeni.cl/admin/neni/indicadores
curl -sSI https://panel.florerianeni.cl/app
curl -fsSI https://florerianeni.cl/
```

Espera salud 200, indicadores por la API pública 404 y autenticación de Access para el panel. Valida también desde otra red. Si falla el aislamiento, detén el conector con `sudo infra/prod/neni --profile tunnel stop tunnel` y corrige las rutas. Crea la primera invitación en una consola privada solo cuando tengas confirmado el correo del operador.

```bash
read -r -p 'Correo del administrador verificado: ' CORREO_ADMIN
sudo infra/prod/neni exec medusa medusa user --invite -e "$CORREO_ADMIN"
```

Usa el token de invitación en el dominio privado del panel, no lo compartas. Una vez creada la cuenta, consulta los IDs de operadores en esa misma consola.

```bash
sudo infra/prod/neni exec -T postgres sh -ec 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
select id, email from "user" where deleted_at is null;
SQL
nano infra/prod/.env.prod
sudo infra/prod/neni up -d --no-build --wait medusa
```

Asigna a `NENI_ANALYTICS_OPERATORS` los IDs `user_…` autorizados, separados por coma. Entra a **https://panel.florerianeni.cl/app/inteligencia**. La medición opcional solo se ofrece tras revisar la [guía de privacidad y KPI](INTELIGENCIA_NENI.md), cambiar `NENI_ANALYTICS_ENABLED=true` y `PUBLIC_NENI_ANALYTICS=true` y volver a compilar y recrear la tienda y Medusa. Ningún paso habilita cobros.

## 5. Bot de Telegram

Usa [@BotFather](https://t.me/BotFather), con insignia verificada. La API está documentada en [Telegram Bot API](https://core.telegram.org/bots/api). El informe se calcula en Medusa. El bot necesita HTTPS saliente 443, sin puertos entrantes, webhook, token en React ni consultas continuas de mensajes. Telegram es externo al taller y verá los agregados enviados. Limita el acceso al teléfono, activa verificación en dos pasos y revisa antes de autorizar información financiera.

**Prueba inicial sin Telegram.** Funciona con la base migrada y el canal configurado. No necesita el token. El ejemplo del backend es `000000000:FICTICIO_REEMPLAZAR_EN_EL_SERVIDOR`. Está diseñado para fallar antes de hacer una llamada.

```bash
sudo infra/prod/neni exec -T -e NENI_TELEGRAM_MODE=preview medusa medusa exec ./src/scripts/telegram.js
```

1. En Telegram envía `/newbot` a BotFather. Nombre sugerido «Neni · Taller privado». Elige un usuario disponible terminado en `bot`, por ejemplo `NeniTallerAvisosBot`. Copia el token solo en tu gestor de secretos. Si se filtra, revócalo en BotFather y rota el archivo. No publiques el token ni lo uses en la barra de direcciones.
2. Vuelve a la sesión SSH donde definiste `guardar_secreto_neni` en el paso 4. Si cerraste la terminal, redefine la función. Guarda el token real y recrea Medusa para montar el secreto de solo lectura. El asistente detecta el archivo al ejecutarse con sudo. Mantén `NENI_TELEGRAM_ENABLED=false` durante las pruebas.

```bash
guardar_secreto_neni 1000 /etc/neni/telegram-token
sudo infra/prod/neni config --quiet
sudo infra/prod/neni up -d --force-recreate --no-build --wait medusa
sudo infra/prod/neni exec -T medusa test -r /run/secrets/telegram
PAREO=$(openssl rand -hex 12)
printf 'Envía al chat privado de tu bot el mensaje /start %s\n' "$PAREO"
```

3. Abre el bot recién creado en la cuenta de Telegram que recibirá los avisos. Escribe el mensaje completo impreso, incluido el código. En los siguientes diez minutos ejecuta la consulta. No es un número de teléfono. El script identifica la conversación privada con `getMe` y `getUpdates` y solo imprime el usuario del bot y el ID del chat vinculado. Usa un bot nuevo sin webhook y sin otro consumidor de actualizaciones.

```bash
sudo infra/prod/neni exec -T -e NENI_TELEGRAM_MODE=identify -e NENI_TELEGRAM_PAIR="$PAREO" medusa medusa exec ./src/scripts/telegram.js
unset PAREO
nano infra/prod/.env.prod
sudo infra/prod/neni up -d --no-build --wait medusa
```

Asigna el ID obtenido a `NENI_TELEGRAM_CHAT_ID`. Verifica el nombre de usuario y que el chat sea efectivamente el del taller. La función de identificación no guarda mensajes ni configura destinatarios automáticamente.

4. **El comando siguiente sí envía una prueba real**, sin ventas ni información de clientes. Solo ejecútalo si lo autorizas y el destinatario está verificado. Confirma en el teléfono que recibiste «Prueba privada de Neni».

```bash
sudo infra/prod/neni exec -T -e NENI_TELEGRAM_MODE=test medusa medusa exec ./src/scripts/telegram.js
```

5. Si quieres recibir el informe privado, modifica `NENI_TELEGRAM_ENABLED=true` en `infra/prod/.env.prod`. Comprueba que `NENI_TELEGRAM_CHANNEL=Neni Web` coincida con el canal habilitado. Vuelve a aplicar con `sudo infra/prod/neni up -d --no-build --wait medusa`. El trabajo compartido de Medusa revisa cada 15 minutos desde las 09:00 de Santiago y reserva en PostgreSQL un informe por canal y día anterior. Encenderlo por la tarde puede producir el primer aviso en el siguiente ciclo. Para apagarlo cambia a `false` y vuelve a aplicar. La vista previa y la prueba manual son independientes de esta bandera.
6. El resumen incluye pedidos registrados, neto, contribución solo si es conocida, entrega, embudo voluntario, búsquedas, ramo con más exposición y errores. No envía IDs de compradores, carritos, IP, ubicaciones ni dedicatorias. El inventario de ejemplo se omite fuera del laboratorio. No hay comandos entrantes para extraer ventas. Si falta un aviso, revisa la VM desde otro dispositivo. No puede avisar de su propia caída.

```bash
sudo infra/prod/neni exec -T postgres sh -ec 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
select day, state, updated from neni_digest order by updated desc limit 10;
SQL
```

`sent` indica confirmación de la API, sin confirmar lectura en el celular. Ante `failed` o `pending` revisa el chat. Una desconexión puede ocurrir tras la entrega. Si pasaron 15 minutos y verificaste que no llegó, el reintento manual del informe de ayer, con envíos habilitados, es `sudo infra/prod/neni exec -T -e NENI_TELEGRAM_MODE=retry medusa medusa exec ./src/scripts/telegram.js`. Los días anteriores se consultan directamente en el panel. No hay garantía de entrega exactamente una vez.

## 6. Rutina de validación y actualización

- Antes de abrir la tienda confirma que el panel pide autenticación, que la API pública rechaza rutas privadas y que el catálogo muestra fotos y CLP en celular. En **Calidad de datos** revisa canal, última recepción y tamaño de muestra. Nunca pegues aquí salidas completas de `docker inspect`, `config` sin `--quiet` o variables de ambiente.
- Ejecuta el [ensayo de Pink Neni](INTELIGENCIA_NENI.md) en un entorno aislado. Comprueba que los indicadores no cambian cuando se rechaza la medición y que una segunda visita voluntaria diferencia avance automático y miniatura. Evita carritos ficticios en la instancia real.
- Antes de migrar, guarda [base y medios con cifrado y restauración ensayada](RECUPERACION_NENI.md). Conserva por separado la configuración, el SHA, las llaves de recuperación y los secretos. Los mensajes ya enviados no son un respaldo.
- Para actualizar una VM existente, revisa los cambios y detén la entrada durante la migración. En una restauración sin bot verificado deja el envío desactivado. No resiembres. La opción «tienda» presupone el frontend en la misma VM.

```bash
cd ~/FloreriaNeni
git status --short
git switch v3.1
git pull --ff-only origin v3.1
sudo infra/prod/neni --profile tienda --profile tunnel config --quiet
sudo infra/prod/neni --profile tienda build medusa tienda
sudo infra/prod/neni --profile tunnel stop tunnel
sudo infra/prod/neni stop medusa
sudo infra/prod/neni run --rm --no-deps medusa medusa db:migrate
sudo infra/prod/neni --profile tienda up -d --no-build --wait medusa tienda caddy
sudo infra/prod/neni exec -T medusa curl -fsS http://127.0.0.1:9000/health
sudo infra/prod/neni exec -T -e NENI_TELEGRAM_MODE=preview medusa medusa exec ./src/scripts/telegram.js
```

Solo tras comprobar salud y contenido vuelve a iniciar el túnel. Reiniciar sin aplicar cambios de configuración se hace con `sudo infra/prod/neni restart medusa`. Si se modificó el entorno usa `up -d --wait`. Si no inicia, revisa en privado `sudo infra/prod/neni logs --tail 80 medusa` y `sudo infra/prod/neni ps`. No borres la VM, discos ni volúmenes por un error de aplicación.

## Alcance comprobado

Se validaron Compose base y con complementos, ambas configuraciones de Caddy y el servicio estático con portada, entrega y rechazo de ruta privada dentro de un contenedor local sin red externa. Buildx completó la comprobación estática de los dos Dockerfiles para `linux/arm64` sin advertencias. El comando de vista previa se ejecutó también con el JavaScript compilado de Medusa. Se comprobaron los manifiestos de [Node](https://registry.hub.docker.com/v2/repositories/library/node/tags/22.22.0-bookworm-slim) y [cloudflared](https://registry.hub.docker.com/v2/repositories/cloudflare/cloudflared/tags/2026.12.2) para Linux ARM64. Las compilaciones del proyecto y las pruebas de Medusa corrieron en Linux x86-64. No se construyó ni arrancó toda la pila en OCI. Quedan por verificar en la VM elegida los recursos disponibles, compilación ARM, permisos de archivos, acceso, DNS, túnel, entrega real al bot y restauración externa. No se creó cuenta, se contrató infraestructura ni se enviaron mensajes.
