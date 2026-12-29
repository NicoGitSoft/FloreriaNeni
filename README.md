# Florería Neni · Taller de flores en Santiago

**Rama v3.1 · Desarrollo y pruebas.** La tienda muestra el catálogo, conserva el carrito y guarda una preferencia de retiro o despacho. Guardar datos no envía un pedido al taller, no reserva flores y no cobra. El planificador funciona con una jornada ingresada manualmente.

[Oracle, Docker y Telegram](docs/ORACLE_TELEGRAM_NENI.md) · [Inteligencia de negocio para Denise](docs/INTELIGENCIA_NENI.md) · [Auditoría y pendientes](AUDITORIA.md) · [Reglas de Denise](docs/NENI_PRODUCTION_LOGIC.md) · [Hoja de ruta](docs/IMPLEMENTATION_ROADMAP.md) · [Ecosistema open source e-commerce](docs/ECOSISTEMA_OPEN_SOURCE_ECOMMERCE.md)

## Levantar el entorno local

Desde la raíz, usa Node 22.22+ o 24, pnpm 10.34.6, Docker con Compose v2, Bash, OpenSSL y curl. En Codespaces el contenedor instala las dependencias. Conserva los puertos privados y revisa las URL de reenvío si cambia el Codespace.

### Primera instalación

```bash
git switch v3.1
corepack enable
corepack prepare pnpm@10.34.6 --activate
pnpm install --frozen-lockfile
pnpm neni:setup
pnpm neni:dev
```

Usa `neni:setup` únicamente en desarrollo. Genera archivos de entorno, reescribe conexiones y CORS locales, arranca PostgreSQL y Redis, migra, prepara el índice y completa el catálogo. Conserva los volúmenes y sus credenciales juntos. En una instalación existente, respalda antes de migrar.

Para probar galerías, cupones, reseñas y el carrito con destinatario consulta la [guía del laboratorio comercial](docs/LABORATORIO_COMERCIAL.md).

Para crear el primer administrador local desde otra terminal, usa un correo propio y una contraseña única.

```bash
read -rp 'Correo del administrador local: ' ADMIN_EMAIL
read -rsp 'Contraseña local: ' ADMIN_PASSWORD && echo
pnpm --filter @dtc/backend exec medusa user -e "$ADMIN_EMAIL" -p "$ADMIN_PASSWORD"
unset ADMIN_EMAIL ADMIN_PASSWORD
```

El comando de Medusa pasa la contraseña como argumento de proceso. Úsalo en una máquina de desarrollo privada.

### Volver a levantar después de apagar el equipo

```bash
docker compose --env-file infra/dev/.env -f infra/dev/compose.yaml up -d
pnpm neni:dev
```

Para reiniciar los procesos por separado, detén el comando conjunto con Ctrl+C y usa dos terminales desde la raíz.

| Servicio | Dirección local | Comando |
|---|---|---|
| Tienda Astro | [4321](http://localhost:4321/) | `pnpm --filter @neni/storefront dev` |
| Backend Medusa | [9000/health](http://localhost:9000/health) | `pnpm --filter @dtc/backend dev` |
| Admin y Taller | [9000/app](http://localhost:9000/app) | Mismo proceso que Medusa |
| PostgreSQL | 127.0.0.1:5433 → 5432 | Servicio Compose `postgres` |
| Redis | 127.0.0.1:6380 → 6379 | Servicio Compose `redis` |
| Prueba Webpay | 127.0.0.1:4319 | `pnpm neni:webpay:test` bajo demanda |

El modo `shared` ejecuta los trabajos de Medusa en el backend. No hace falta levantar un worker adicional. Si lanzaste cada aplicación en su terminal, usa Ctrl+C en la que falló y repite su comando. No ejecutes el conjunto y los procesos individuales al mismo tiempo.

### Diagnóstico y parada

```bash
pnpm neni:status
docker compose --env-file infra/dev/.env -f infra/dev/compose.yaml ps
docker compose --env-file infra/dev/.env -f infra/dev/compose.yaml logs --tail 60 postgres redis
ss -ltnp | grep -E ':(4321|9000|5433|6380|4319)\b'
```

Si falla solo Redis, ejecuta `docker compose --env-file infra/dev/.env -f infra/dev/compose.yaml restart redis`. Para detener las bases sin borrar volúmenes usa `docker compose --env-file infra/dev/.env -f infra/dev/compose.yaml stop`. Evita `down -v` si quieres conservar datos.

| Síntoma | Revisión |
|---|---|
| Catálogo vacío o HTTP 401 | Revisa el canal Neni Web y la clave publicable en Admin. Actualiza el entorno de Astro y reinicia o recompila. |
| El navegador bloquea la API | Comprueba que el origen real de la tienda figure en STORE_CORS y que PUBLIC_MEDUSA_BACKEND_URL apunte al backend. |
| Error tras cambiar de rama | Ejecuta `pnpm install --frozen-lockfile`. Con respaldo y las bases arriba, ejecuta `pnpm --filter @dtc/backend exec medusa db:migrate`. |
| HTTP 429 en checkout | Espera el intervalo de Retry-After. El limitador actual es por IP y proceso. |
| HTTP 503 en pagos o cierre | Bloqueo intencional hasta implementar reservas y autorización de cobro. |

## Mapa del repositorio

| Componente | Ubicación |
|---|---|
| Portada, checkout, React, estilos | [pages](apps/storefront/src/pages), [components](apps/storefront/src/components), [styles](apps/storefront/src/styles) |
| Fotos, logotipos e ilustraciones | [public/images](apps/storefront/public/images) |
| API cliente, CLP y colores | [storefront/src/lib](apps/storefront/src/lib) |
| Servidor, módulos y controles HTTP | [medusa-config.ts](apps/backend/medusa-config.ts), [middlewares.ts](apps/backend/src/api/middlewares.ts) |
| Checkout y validación | [POST /store/neni/checkout](apps/backend/src/api/store/neni/checkout) |
| Catálogo inicial, precios CLP, demostraciones y verificaciones | [backend/src/scripts](apps/backend/src/scripts) |
| Inventario y planificador | [inventario](apps/backend/src/utils/inventory), [jornada](apps/backend/src/modules/production), [Admin](apps/backend/src/admin/routes/taller) |
| Operación y despliegue | [scripts](scripts), [desarrollo](infra/dev), [producción](infra/prod) |

La tienda es estática y consulta a Medusa en el navegador. Prueba [Ophelia](http://localhost:4321/?producto=ophelia). Los importes vienen del backend. La semilla añade productos faltantes y conserva diseños existentes. Para editar un producto existente utiliza Admin.

## Planificar compras y preparación

En una base de desarrollo con el catálogo instalado, usa `pnpm neni:insumos` y entra en **Producción e insumos** de Medusa. Allí puedes calcular un lote, recibir compras, editar temporadas y registrar mermas con el inventario del laboratorio. Consulta la [guía práctica](docs/LABORATORIO_COMERCIAL.md#producción-compras-y-merma) y las [16 recetas del taller](docs/RECETAS_TALLER.md).

Para simular horarios de forma independiente, abre **Taller**. Carga una copia del [ejemplo JSON](apps/backend/src/modules/production/example.json), ajusta las cantidades y pulsa **Planificar jornada**. Puedes guardar los datos de entrada e imprimir la lista. Las casillas son temporales y se reinician al recalcular. Evita nombres, teléfonos y direcciones en el archivo.

También puedes usar la terminal sin levantar la tienda ni la base.

```bash
pnpm neni:plan
mkdir -p jornadas
cp apps/backend/src/modules/production/example.json jornadas/lunes.json
pnpm neni:plan jornadas/lunes.json
```

- **Materiales**. Usa la misma unidad en receta y stock. En `stock` ingresa lo libre antes de la merma registrada en `waste`. No vuelvas a descontar pérdidas ya contabilizadas. `lossPercent` aplica únicamente a paquetes nuevos. `packCLP` es el costo del paquete.
- **Recetas**. Incluye follaje y embalaje en `ingredients`. Usa minutos por unidad, incluido el armado. El límite predeterminado es tres por diseño y día. En `committedUnits` y `committedMinutes` anota solo compromisos ajenos a la lista.
- **Pedidos**. Usa una referencia única, hora local, zona y modalidad. El itinerario ordena por hora solicitada, sin calcular rutas ni tiempos de viaje.
- **Resultado**. Dos ramos del ejemplo requieren diez rosas. De nueve, una se pierde. Faltan dos y se proyecta comprar un paquete de 25 con rendimiento de 20. La compra reduce la capacidad de 180 a 90 minutos. Los valores del ejemplo son ficticios.
- **Alertas**. Revisa domingos, corte de las 14 h de Santiago, materiales faltantes para hoy, cupos y minutos. La simulación no garantiza disponibilidad. El comando devuelve 2 si hay alertas y 1 si los datos son inválidos.

## Pruebas y pagos

```bash
bash scripts/neni-check.sh
pnpm audit --prod
pnpm audit
```

El chequeo incluye pruebas del storefront, pagos simulados, unidades del backend, TypeScript de la tienda y ambas compilaciones. Para compilar se necesita PUBLIC_MEDUSA_PUBLISHABLE_KEY. Si solo verificas el build en un entorno aislado usa `PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_local_test bash scripts/neni-check.sh`. Nunca publiques ese resultado.

Con una **base local descartable** y Medusa iniciado, `pnpm neni:test:store` crea un carrito de prueba, verifica el catálogo de referencia, Ophelia a $42.000, retiro, despacho y el bloqueo de pagos. Deja un carrito sin completar. Para ensayar inventario en esa base usa `pnpm neni:bootstrap:inventory-demo` y luego `pnpm --filter @dtc/backend exec medusa exec ./src/scripts/verify-inventory-bom-demo.ts`.

**Webpay Plus**. Para verificar solo creación y estado inicial utiliza `pnpm neni:webpay:test --check`. Si la red requiere un proxy ya configurado, en Node 24 puedes anteponer `NODE_USE_ENV_PROXY=1`. Desde un equipo local con acceso a Transbank, ejecuta `pnpm neni:webpay:test` y abre la URL que imprima. Utiliza solo [datos de integración](https://www.transbankdevelopers.cl/documentacion/como_empezar). El proceso de prueba usa el SDK de Transbank, $1.000 ficticios, retorno local y comprobación del resultado. Se detiene con Ctrl+C o tras diez minutos de escucha. No registra órdenes ni modifica el carrito. La deduplicación dura una ejecución.

## Configuración y despliegue

[Investigación de hosting, costos en Chile y mediciones](docs/HOSTING_NENI.md) · [Guía de publicación y recuperación](docs/PRODUCTION_CHILE_GUIDE.md)

- Con Medusa local inicializado y encendido, `pnpm neni:vitrina` genera `apps/storefront/dist-vitrina` para Pages con precios de referencia, contacto por WhatsApp y sin carrito. Una vez publicada, la laptop puede apagarse. Reconstruir y volver a publicar tras cada cambio. La salida normal `dist` necesita API en línea.
- `pnpm neni:costos` compara infraestructura, demanda y transferencias. `node scripts/neni-costos.mjs --html > Arquitectura-Neni.html` genera el informe interactivo local con [preguntas de ingeniería](docs/PREGUNTAS_INFRA.md). `pnpm neni:medir` prueba lecturas en Medusa local de laboratorio.
- `pnpm neni:backup` descarga por SFTP la copia cifrada más reciente al equipo de casa, tras [configurar servidor, claves y receptor](docs/RECUPERACION_NENI.md). No activa ningún cron. Para ensayar la restauración usa `bash scripts/neni-restore-test.sh ARCHIVO.tar.age /ruta/privada.txt`.

- `infra/dev/.env` contiene la conexión de desarrollo. `apps/backend/.env` contiene DATABASE_URL, REDIS_URL, CORS, JWT_SECRET y COOKIE_SECRET. Nunca publiques estos valores.
- `apps/storefront/.env` solo debe contener la URL pública y la clave publicable de tienda. En hosting estático, las variables quedan incorporadas al compilar.
- Para preparar Compose productivo copia `infra/prod/.env.example` a `infra/prod/.env.prod` con permisos 600. Genera valores hexadecimales independientes con `openssl rand -hex 32`. Verifica sin imprimir secretos con `docker compose -p prod --env-file infra/prod/.env.prod -f infra/prod/compose.prod.yaml config --quiet`.
- Compose `prod` ya no publica puertos en la VM. Requiere definir ADMIN_DOMAIN. Los orígenes de API y panel están separados y el perfil `tunnel` se habilita después de configurar Access. Si ya usabas la plantilla antigua, prepara la transición y una copia de datos y fotos antes de recrear contenedores o cambiar el proxy.
- No ejecutes el endurecimiento de Ubuntu a ciegas. Modifica swap, firewall y tareas del sistema. Consulta [los pendientes de producción](AUDITORIA.md) antes de habilitar ventas.
