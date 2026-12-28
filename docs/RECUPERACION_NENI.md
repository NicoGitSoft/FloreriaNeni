# Florería Neni · Recuperar el taller sin depender del disco de una VM

28 de diciembre de 2026 · [Decisión, costos y red](HOSTING_NENI.md) · [Despliegue y comandos de restauración](PRODUCTION_CHILE_GUIDE.md#3-respaldar-descargar-y-recuperar) · [Preguntas de operación](PREGUNTAS_INFRA.md)

## Qué hay que proteger

La pausa tolerable es una noche. Propongo como objetivo restablecer la operación en 8 horas desde detectar el incidente (RTO). El tiempo máximo de datos que se pueden perder (RPO) se decide aparte. Un respaldo cada noche deja hasta un día sin cubrir incluso funcionando bien. Si falla su extracción, la ventana aumenta. Tener acceso al repositorio no recupera pedidos.

| Activo | Se recupera con | Qué falta o se verifica |
|---|---|---|
| Clientes, metadatos, direcciones, identidades, operadores, carritos, pedidos, stock y tablas de los módulos guardados en esa base | PostgreSQL completo, `pg_dump -Fc` y `pg_restore` | Exportar solo filas de customer o CSV no conserva credenciales ni relaciones. Crear roles, extensiones y base en destino. Revisar proveedores externos de identidad |
| Imágenes administradas en Medusa | Volumen `static` en `media.tar` | Las fotos versionadas se recuperan de Git. Si se cambia a objetos, proteger también ese bucket y las referencias |
| Sesiones, colas, eventos pendientes | Redis AOF local y conciliación externa | El script no incluye Redis. Drenar procesos, forzar sesión nueva, reconciliar tareas y pagos antes de reactivar workers |
| Binarios y despliegue | Git SHA, lockfile, build por plataforma y registro privado o archivo de imagen Docker con su digest | `image-id` identifica el contenedor. No incluye sus capas. Guardar la revisión compatible y los artefactos aparte |
| Configuración y acceso | Bóveda externa con MFA y recuperación de emergencia | `.env.prod`, claves de cifrado de módulos, JWT/cookies, DNS, CORS, IAM, túnel, rutas Access, certificados, proveedores de pago y correo. Inventariar y poder reemitir secretos |
| SO y disco de arranque | Volumen conservado, imagen o snapshot exportable | Puede incluir claves privadas y datos sensibles. No incluye automáticamente IP, redes, IAM, discos separados ni estado de RAM |
| Pagos, DTE y pedidos manuales | Conciliación con fuentes externas autorizadas | Confirmar monto, identificador único, despachos, anulaciones y estado. Nunca repetir un cargo basándose en una cola |

**Piloto con datos ficticios**. Un archivo diario cifrado, más otro antes de cambios. Monitor externo si no hay copia verificada en 30 horas. Para ventas propongo una base física consistente más [archivado continuo de WAL y recuperación a un instante](https://www.postgresql.org/docs/15/continuous-archiving.html), fuera de la VM. Utilizar pgBackRest o un servicio PostgreSQL con PITR verificado. Meta de 15 minutos de pérdida máxima, alertar si el último punto recuperable se retrasa más de 10 min y pasar a registro manual al superar el objetivo. Programar archivado aun con baja actividad, controlar espacio de pg_wal, practicar recuperación antes de cada campaña. Una copia lógica no acepta WAL. No se ha instalado PITR. Para exigir cero pedidos confirmados perdidos se necesita persistencia síncrona en otro dominio de fallo antes de confirmar y pruebas de conmutación. No se logra con cron.

## Guardar manualmente o retirar desde casa

Instalar Linux, Bash, GNU coreutils, OpenSSH y util-linux en el receptor. Una Raspberry Pi con SSD y suficiente espacio puede hacer el retiro sin Node ni Docker. La laptop sirve si está encendida. La llave privada de descifrado age puede quedarse desconectada. Mantener dos copias protegidas de esa llave en ubicaciones distintas. [Preparar la llave pública y el servicio](PRODUCTION_CHILE_GUIDE.md#copia-cifrada-con-age).

1. En la VM crear un usuario dedicado `neni-lectura` y grupo homónimo sin privilegios ni acceso a Docker. Preparar `/srv/neni-sftp/var/backups/neni`. Todos los componentes hasta `/srv/neni-sftp` incluidos deben ser de root y sin escritura de grupo u otros. Padres interiores transitables. Directorio final root:neni-lectura 0750. Copias 0640, temporales 0700. Solo la clave pública SSH del receptor se autoriza en un archivo de root. Separar la cuenta de administración.
2. Acceder por red privada autorizada o IP de origen restringida, con llaves y sin contraseñas. Ejemplo para el final de sshd_config. Validar con `sudo sshd -t`, conservar la sesión administrativa abierta y probar en otra antes de cerrar.

```text
Match User neni-lectura
    ChrootDirectory /srv/neni-sftp
    AuthorizedKeysFile /etc/ssh/authorized_keys/%u
    ForceCommand internal-sftp -R -d /
    AuthenticationMethods publickey
    PasswordAuthentication no
    DisableForwarding yes
    PermitTTY no
Match all
```

3. En casa, añadir a `~/.ssh/config` el alias con la IP o nombre privado de la VM. Fijar la clave del servidor en known_hosts comprobando la huella SHA-256 contra la consola del proveedor por otro canal. Si se reconstruye y cambia, verificar la nueva antes de sustituirla.

```text
Host neni-copias
    HostName IP_PRIVADA_O_NOMBRE_ALCANZABLE
    User neni-lectura
    Port 22
    IdentityFile ~/.ssh/neni_retirar
    IdentitiesOnly yes
    StrictHostKeyChecking yes
```

4. Para obtener una copia nueva a demanda, ejecutar en la VM como administrador, con Docker, age y el repositorio controlado por administración. Si el proyecto Compose se llama distinto de prod, definir `NENI_PROJECT`. Pausar escrituras, especialmente cambios de imágenes, o usar una ventana controlada. El dump y la lectura de archivos suceden en instantes distintos.

```bash
cd /opt/neni
sudo env NENI_READER_GROUP=neni-lectura bash scripts/neni-backup.sh \
  /srv/neni-sftp/var/backups/neni /etc/neni/destinatarios.txt
```

5. Desde casa, en la raíz de una copia del repositorio, escoger uno de estos comandos equivalentes.

```bash
pnpm neni:backup
bash scripts/neni-retirar-copia.sh neni-copias "$HOME/Respaldos/Neni" /var/backups/neni
```

El comando recoge la última copia ya generada. El directorio remoto es relativo a la raíz del chroot. El receptor inicia la conexión, sin abrir puertos en casa. Lee `latest`, comprueba fecha UTC, tamaño y SHA-256, reanuda un archivo parcial del mismo nombre y evita repetir una copia válida. Descargas inválidas quedan apartadas. Si el servidor ha publicado una nueva, retira la nueva. No replica todo el historial. El hash detecta errores de transporte. Un origen comprometido puede sustituir también el manifiesto. Mantener versiones sin permiso de borrado desde la VM y verificar recuperaciones. La protección de datos personales también aplica al receptor, al equipo de pruebas y a los archivos temporales.

## Automatizar sin pagar por un servicio de respaldo

Ejemplo de entradas en dos crontabs separadas. Rutas absolutas, hora UTC configurada en los equipos, monitor externo de código de salida, edad y espacio. Crear directorios de registro con permisos restringidos. No instalar además el cron de ejemplo de la guía antigua sobre la misma carpeta.

```cron
# VM, crontab de root
20 3 * * * NENI_READER_GROUP=neni-lectura /bin/bash /opt/neni/scripts/neni-backup.sh /srv/neni-sftp/var/backups/neni /etc/neni/destinatarios.txt >>/var/log/neni-copia.log 2>&1
```

```cron
# Pi o laptop, crontab del usuario receptor
10 * * * * /bin/bash /opt/neni/scripts/neni-retirar-copia.sh >>"$HOME/neni-retiro.log" 2>&1
```

En la laptop un temporizador systemd con `OnCalendar=hourly` y `Persistent=true` recupera la ejecución perdida al encender. El encendido tardío no rescata datos si se perdió la VM antes de retirar. Para reducir ese riesgo configurar además `NENI_BACKUP_REMOTE` con rclone y destino privado independiente que impida reescritura y borrado. Otro receptor puede descargar de ese destino para no duplicar la salida del origen. Programar retención separada y probada, por ejemplo 7 locales y 30 externas durante el piloto, ajustando a privacidad, obligaciones y capacidad. Los scripts no borran copias antiguas. Con 0,5 GB por copia reservar 3,5 GB locales más temporales y 15 GB remotos. Medir el espacio real y alertar al 70 %. La energía, el SSD y el enlace doméstico tienen costo.

## Espacio para restaurar

Antes del ensayo revisar `df -h`, `df -i` y `docker system df` en el almacenamiento de Docker, en el directorio de trabajo y en el de temporales. Presupuestar archivo cifrado, dump y tar descifrados, fotos extraídas, capas de contenedores, base descomprimida con índices y WAL, además de espacio libre para escrituras. Medir la base con `SELECT pg_size_pretty(pg_database_size(current_database()));`. Si no cabe, elegir un destino más amplio o liberar solo recursos desechables del ensayo. Evitar limpiezas globales de Docker. El tamaño del archivo cifrado por sí solo no permite dimensionar el destino.

## Cuando el servicio cae

1. Registrar hora e incidente, impedir dos escritores y conservar evidencia. Si hay riesgo de intrusión, aislar y reconstruir desde una base limpia, rotar accesos y revisar exposición de datos. Cambiar a la vitrina de contingencia previamente verificada. Designar una persona para tomar pedidos manuales.
2. Durante los primeros 15–30 minutos revisar estado del proveedor, Access, Tunnel, DNS, salud interna, espacio, memoria, última publicación y logs sin datos personales. Si `/health` interno funciona y la API externa no, revisar el túnel antes de recrear la VM. Si solo cayó el proceso, reiniciar solo ese servicio. No dar de baja la única instancia para diagnosticar.
3. Si se perdió el sistema y el volumen está sano, preservar el original y recuperar desde un clon o snapshot. Si está dañado o se perdió la cuenta, desplegar Linux limpio y la revisión compatible en otro host. Configurar red aislada, bóveda y medios. No conectar todavía pagos, correos, túnel público ni workers con efectos externos. Si A1 no tiene cupo, pasar a x86 con una imagen Docker compilada para esa arquitectura.
4. En el equipo de confianza, ensayar `bash scripts/neni-restore-test.sh ARCHIVO.tar.age /ruta/neni-privada.txt`. Deshabilitar salida de red externa durante la recuperación. Usar luego [los comandos de carga](PRODUCTION_CHILE_GUIDE.md#copia-cifrada-con-age) con una base vacía y directorio de medios nuevo. Transferir los archivos validados por canal cifrado, conservar la clave privada fuera de la VM. Si falla la carga, descartar solo el destino de ensayo y repetir en limpio. No sembrar el catálogo ni ejecutar migraciones de una versión posterior durante el rescate.
5. Comprobar conteos, último ID y fecha frente al libro independiente, acceso de operador y cliente sintético, imágenes, inventario, reserva del último cupo, precios CLP y carro. Conciliar compras y pagos posteriores a la copia con el proveedor. Marcar las tareas ya enviadas antes de reactivar avisos.
6. Con el origen antiguo aislado, conectar el nuevo túnel, verificar HTTPS, CORS, Access y rechazos del panel por la API pública. Volver a la compilación dinámica. Si falla, retirar el nuevo origen y mantener la vitrina. Nunca volver a una base antigua sin reconciliar escrituras nuevas. Crear una copia verificada, anotar minutos y punto recuperado. Repetir mensualmente y antes de campañas. Solo entonces considerar retirar recursos antiguos.

## Qué ocurre al destruir y recrear

| Situación | Efecto y decisión |
|---|---|
| Reiniciar o parar A1 | La instancia conserva su configuración. Parar desde OCI según [tipo y facturación](https://www.oracle.com/cloud/compute/faq/). El disco persiste y consume cuota. No hay recargo por pulsar reinicio dentro del nivel gratuito. Confirmar estado en consola |
| Terminar A1 | Se libera el cómputo. Por [defecto se conserva el arranque](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/terminatinginstance.htm). No marcar eliminación permanente de discos. Verificar el volumen y su copia antes. Las horas consumidas siguen contando. Cambian identificadores y pueden cambiar IP. No hay reserva de capacidad para mañana |
| Dos máquinas para conmutar | En 31 días, 1.488 OCPU-h y 8.928 GB-h dejan 12 OCPU-h y 72 GB-h aritméticas. No conceden permiso para usar dos A1 completas en paralelo. Aplican también máximos simultáneos y límites del compartimento. Con tres discos de 60 GB se usan 180 de 200 GB combinados, sin contar otros volúmenes. Validar precios y cupos |
| Volumen de arranque conservado | Desde su página de detalles crear instancia compatible en el dominio de disponibilidad correcto. O adjuntar como datos para rescatar archivos. Si hay copia, [Boot Volume Backups → Actions → Restore Boot Volume](https://docs.oracle.com/en-us/iaas/Content/Block/Tasks/create-restore-bv-boot-volume-backup.htm), luego crear instancia desde el nuevo volumen. Una instantánea en caliente puede reflejar un corte de energía |
| Cuenta o región inaccesible | Usar la copia independiente, otra arquitectura si hace falta y credenciales de recuperación de DNS. Una instantánea dentro de la misma cuenta no cubre este fallo |
| Pages o Tunnel | En Pages volver a desplegar el artefacto o hacer rollback. En Tunnel revocar el conector perdido y sustituirlo. Borrar Pages no libera CPU de Oracle. Ninguno de estos productos Cloudflare aloja un disco de arranque QCOW2 |

## Imagen completa y portabilidad

**Ruta OCI documentada, pendiente de ensayo con cuenta real.** Revisar IAM, cuota de imágenes, tamaño de disco, licencia y permisos de exportación de la imagen base antes de contratar. Una imagen de plataforma, de Marketplace o derivada de Marketplace tiene restricciones de exportación. No asumir que el acceso gratuito incluye una ida y vuelta de imágenes.

1. Verificar la copia externa de datos. Programar pausa. [Compute → Instances → instancia → Create custom image](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/custom-images-create.htm). OCI apaga y vuelve a iniciar durante la captura. Proteger los volúmenes adjuntos por separado.
2. [Compute → Custom images → Actions → Export](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/custom-images-export.htm). Bucket privado. Elegir `.oci` para recuperar en OCI con metadatos de imagen, o `.qcow2` para probar un hipervisor compatible. [Formatos y restricciones](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/imageimportexport.htm). Una imagen no es una declaración de redes, DNS, permisos ni recursos.
3. Desde casa usar consola o CLI de Object Storage con permisos mínimos. [OCI CLI](https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/os/object/get.html). La imagen exportada está en un bucket. SCP solo sirve si el archivo ya existe en una máquina accesible por SSH. Cifrar el almacenamiento local y verificar la suma del archivo completo tras cada copia. No duplicar un disco en vivo con dd ni abrir almacenamiento público.

```bash
# Requiere OCI CLI configurada en casa y un archivo exportado con ese nombre
umask 077
oci os object get --bucket-name "$BUCKET" --name neni.oci --file neni.oci
sha256sum neni.oci > neni.oci.sha256
# Al recuperar, con el archivo y su manifiesto custodiados
sha256sum -c neni.oci.sha256
oci os object put --bucket-name "$BUCKET_DESTINO" --name recuperacion-neni.oci --file neni.oci --no-overwrite
```

4. [Compute → Custom images → Import image](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/custom-images-import.htm). Seleccionar el formato exacto y el objeto privado. Con .oci se conserva el modo de lanzamiento. Validar arquitectura, firmware, red DHCP, drivers y tamaño. Para [Linux externo sobre ARM](https://docs.oracle.com/en-us/iaas/Content/Compute/References/bringyourownimage.htm) se requiere paravirtualización. Esperar estado disponible. [Seleccionar imagen → Create instance](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/custom-images-launch.htm). Probar primero aislado. Un archivo `.oci` no se pasa directamente a qemu-img como QCOW2.
5. Restaurar los datos más recientes según la ruta elegida, sin sobrescribir en caliente una base preexistente. Una imagen antigua puede arrancar automáticamente workers, agentes y conectores con claves antiguas. Bloquear salidas en la red antes del primer arranque.

[Precio de imágenes personalizadas](https://www.oracle.com/cloud/price-list/) al mismo precio que Object Storage Standard. [Tarifa B91628](https://apexapps.oracle.com/pls/apex/cetools/api/v1/products/?partNumber=B91628&currencyCode=USD) de referencia US$0,0255 por GB-mes facturable. Unos 20 GB íntegramente facturables serían US$0,51 por mes. Imagen y objeto exportado pueden ocupar espacio simultáneamente. [Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) tras la prueba en cuenta solo gratuita distingue 20 GB combinados y 50.000 solicitudes al mes, frente a 10 GB Standard en la modalidad de pago más otras clases. No asumir que una exportación de 60 GB cabe o que se paga automáticamente el exceso en una cuenta gratuita. Cifrar y custodiar fuera antes de liberar espacio.

**Vultr**. [Compute → Instances → Create Instance → Configure → Snapshot → Deploy](https://docs.vultr.com/products/storage/snapshots/management/restore). Exige disco igual o mayor y revisar DHCP. Restaurar sobre una instancia existente puede destruir su contenido. [Snapshot manual](https://docs.vultr.com/products/storage/snapshots/faq) a US$0,05/GB comprimido al mes, US$1 con 20 GB, separado del backup automático de 20 %. [Cargar ISO](https://docs.vultr.com/how-to-upload-and-use-custom-isos-on-vultr) permite instalar un SO. No obtuve confirmación de exportación y reimportación libre de QCOW2 en ese plan. Tampoco en EcoHosting. En ambos basaría la salida en Linux limpio y datos portables. [DigitalOcean](https://docs.digitalocean.com/products/custom-images/details/features/) admite importación QCOW2 bajo requisitos de Linux y tamaño. [AWS VM Import](https://docs.aws.amazon.com/vm-import/latest/userguide/prerequisites.html) tiene sus propios formatos y requisitos para EC2. No asumir que Lightsail acepta el archivo ni que un SO ARM se convierte a x86 cambiando el contenedor del disco.

## Evidencia de laboratorio

Ensayos del 28 de diciembre de 2026.

- Medusa 2.21.2 compilado en modo producción sobre Node 24.22.3 en el host de ensayo. PostgreSQL 15 y Redis 7 aislados. Alta ficticia con email y contraseña, metadatos, carrito asociado y WebP. El volumen de fotos se presentó al script con un contenedor auxiliar. La construcción Docker final de Medusa quedó pendiente por espacio en este entorno.
- Archivo age de 522.552 bytes generado en aproximadamente 0,32 s. Retiro por SFTP local de solo lectura con clave de servidor fijada, segunda descarga omitida y reanudación tras 141.900 bytes. Archivo alterado rechazado. Ensayo acotado al enlace local.
- Proceso original de Medusa detenido. Descifrado y checksums, pg_restore en base vacía del mismo servidor aislado y nuevo proceso con Redis lógico vacío. Inicio de sesión con la misma contraseña, metadatos, identidad, carrito vinculado, 17 productos y foto idéntica en HTTP. Unos 5,35 s desde descifrar hasta comprobar, sin aprovisionamiento ni red real. Autenticación interna, no exposición pública de /auth. Segunda prueba con PostgreSQL nuevo sin red mediante `neni-restore-test.sh` en 6,60 s.

- Repetición con una orden creada por el módulo Order de Medusa, sin checkout ni pago. Se retiró otra copia por SFTP y se rechazó un manifiesto vencido. Tras restaurar en una base nueva y usar Redis lógico vacío, el módulo confirmó un solo pedido, mismo ID, cliente, moneda CLP, metadatos, entrega del 14 de febrero de 2027 y una línea de dos unidades a $26.000. La verificación independiente en PostgreSQL desechable inicialmente agotó el disco temporal del entorno con el origen y el contenedor auxiliar simultáneos. Al apagar los auxiliares y ejecutar por turnos, terminó correctamente. Resultado de la segunda copia.

```text
db.dump: OK
media.tar: OK
image-id: OK
Archivos de fotos recuperados: 1
 productos | pedidos | clientes | identidades | carritos | operadores
        17 |       1 |        1 |           1 |        1 |          0
```

- Por separado, [CirrOS 0.6.3 x86-64](https://download.cirros-cloud.net/0.6.3/) con suma publicada, disco virtual de 112 MiB. Conversión, verificación y comparación de QCOW2, arranque de una copia en QEMU TCG con 320 MiB, tarjeta virtio y DHCP aislado. Sin tarjeta la espera de DHCP impidió verificar el arranque. Con red restringida llegó a `cirros login:` en 57,56 s. [Referencia de qemu-img](https://www.qemu.org/docs/master/tools/qemu-img.html).

```bash
# Solo con el disco de ejemplo verificado, sin montar ni arrancar la fuente
qemu-img convert -f qcow2 -O qcow2 cirros-0.6.3-x86_64-disk.img copia.qcow2
qemu-img check -f qcow2 copia.qcow2
qemu-img compare -f qcow2 -F qcow2 cirros-0.6.3-x86_64-disk.img copia.qcow2
qemu-system-x86_64 -machine pc,accel=tcg -smp 1 -m 320 -display none -serial stdio \
  -netdev user,id=lan,restrict=on -device virtio-net-pci,netdev=lan,romfile="" \
  -drive file=copia.qcow2,format=qcow2,if=virtio,snapshot=on
```

**Pendiente antes de vender con Medusa**. Ejecutar el despliegue real con otra VM y otra cuenta de recuperación, una orden y una devolución simuladas, reservas y pagos en sandbox. Verificar que el último pedido externo existe una sola vez, los saldos cuadran y el bot no duplica avisos. Cronometrar desde la detección hasta reabrir. Ensayar importación ARM real si se va a depender de ella. No se verificaron credenciales de proveedores, túnel real, stock reservado, facturación ni objetivos de servicio.
