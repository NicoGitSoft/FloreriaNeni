# Laboratorio comercial de Florería Neni

## Abrir el laboratorio en una laptop

La tienda usa Astro en [localhost:4321](http://localhost:4321) y Medusa en [localhost:9000/app](http://localhost:9000/app). Cloud y la laptop tienen bases, contraseñas, carritos y archivos subidos independientes. Git distribuye el código y las fotos incluidas en el catálogo.

En una instalación existente, detén primero el proceso anterior de `pnpm neni:dev` con Ctrl+C. Desde la raíz del proyecto en Bash, con Docker iniciado, ejecuta

```bash
git switch v3.1
git pull --ff-only origin v3.1
pnpm install --frozen-lockfile
docker compose --env-file infra/dev/.env -f infra/dev/compose.yaml up -d
pnpm neni:lab
pnpm neni:dev
```

En una instalación nueva sigue antes [la configuración inicial](../README.md). `pnpm neni:setup` prepara la base y el catálogo y reescribe la conexión de desarrollo. Si vienes de una instalación antigua, respalda la base y aplica las migraciones pendientes con `pnpm --filter @dtc/backend exec medusa db:migrate` antes de ejecutar el laboratorio.

### Acceso y reinicio

Si aún no tienes usuario en esa base, crea uno **una sola vez** desde otra terminal privada, en la raíz del proyecto. Elige tu propia clave. Medusa la recibe como argumento del proceso, así que usa la CLI solo en tu equipo de confianza.

```bash
read -rsp 'Contraseña local de Medusa: ' CLAVE && echo
pnpm --filter @dtc/backend exec medusa user -e admin@neni.test -p "$CLAVE"
unset CLAVE
```

- Para reiniciar la tienda y el panel juntos, presiona Ctrl+C y ejecuta `pnpm neni:dev`. Tras reiniciar el equipo levanta antes los contenedores con el comando de Docker de arriba.
- Si los trabajas por separado, inicia el backend con `pnpm --filter @dtc/backend dev` y Astro con `pnpm --filter @neni/storefront dev`.
- `EADDRINUSE` indica que ya hay un servicio usando el puerto. Comprueba con `ss -ltnp | grep -E ':(4321|9000) '` y `curl http://localhost:9000/health`. Detén la instancia anterior desde su propia terminal.
- Para un teléfono en tu Wi-Fi, usa un origen accesible por el teléfono. Por ejemplo, si la IP sigue siendo 192.168.1.103, usa `PUBLIC_MEDUSA_BACKEND_URL=http://192.168.1.103:9000` en `apps/storefront/.env`. En `apps/backend/.env` incluye `http://192.168.1.103:4321` en STORE_CORS y AUTH_CORS. Si también probarás el panel en red, configura MEDUSA_BACKEND_URL con el origen de Medusa y agrégalo a ADMIN_CORS y AUTH_CORS. Conserva los orígenes locales. En dos terminales usa los comandos separados con `--host 0.0.0.0` al final y abre `http://192.168.1.103:4321/`. Solo en una red privada de confianza.

## Trabajar desde el panel

El idioma inicial es español. Si el navegador ya tenía otra preferencia, elige **Guía del taller → Usar Medusa en español**. Algunas cadenas propias de Medusa y nombres de opciones de datos pueden aparecer en inglés.

1. **Cambiar el fondo de un ramo incluido.** Abre Productos, selecciona Girasoles, Tulipanes o una de las dos opciones de cinco rosas y baja a Fotografías de Neni. Alterna entre Mostrar las fotos originales y Volver a las fotos de estudio IA. Recarga la tienda. El ajuste se guarda en `metadata.fotos_originales`.
2. **Subir fotos propias.** En el producto, abre Medios y edita la galería. Sube las imágenes, ordena, elige la portada y guarda. La tienda muestra la portada una vez y las demás según su orden. Una galería o portada de Medusa reemplaza la selección incluida completa. Para volver a esa selección quita la portada y las imágenes asociadas al producto, previa copia de tus archivos. No necesitas ejecutar IA ni recompilar.
3. **Crear otro ramo.** En Productos, crea un borrador con título, descripción, identificador único, fotos y una variante con precio en CLP. Revisa existencias, perfil de envío y canal de venta **Neni Web**. Publica y recarga la tienda. Por ahora la tarjeta vende la primera variante y la consulta trae hasta 100 productos. Para más tamaños, usa ramos separados hasta incorporar el selector. Cargar una ficha tampoco define la receta del taller ni reserva materiales.
4. **Moderar.** En Reseñas → Publicadas verás los ejemplos de Usuario 1 en Pink Neni, Usuario 2 en Girasoles y Usuario 3 en Tulipanes. Puedes ocultarlos o recuperarlos desde Ocultas. Tanto los puntajes como los comentarios muestran la condición de prueba. El endpoint público excluye las filas de ejemplo en producción.
5. **Marketing.** En Promociones busca `AMOR10` para revisar o desactivar la promoción. Es manual, de tipo porcentaje aplicado al pedido, con una campaña de preventa. Cierra al comenzar el 13 de febrero de 2027 en Santiago (03:00 UTC). La fecha que el cliente desearía recibir el regalo no fija el descuento. El despacho se cotiza por separado.

Las fotos que subas con Medios en desarrollo viven en el almacenamiento de Medusa, fuera de Git. Respalda los archivos locales junto con PostgreSQL. Antes de una apertura pública conviene configurar almacenamiento persistente de objetos, retirar las promociones de ejemplo y separar las bases de laboratorio y producción.

## Simular una compra sin cobrar

`pnpm neni:lab` es opcional. Requiere una base local, catálogo cargado y correos de pedidos desactivados. Repetirlo respeta la moderación y la promoción existentes. No crea usuarios, pedidos ni pagos. En una instalación fuera del plazo no se crea una campaña caducada.

Agrega **Pink Neni** al carrito, escribe **AMOR10** en Código de descuento y pulsa Aplicar. El campo también aparece en Tu selección al continuar. Medusa devuelve $20.000, $2.000 de descuento y $18.000 CLP por los ramos. Puedes quitar el código y volver a aplicarlo antes de guardar.

| Campo | Ejemplo para copiar | Cuándo se pide |
| --- | --- | --- |
| Nombre y apellido | Ana Ejemplo | Siempre |
| Correo | ana@example.test | Siempre. Usa este correo para la tabla de prueba |
| Teléfono | +56900000000 | Siempre |
| Modalidad | Despacho | Despacho o retiro |
| Nombre y teléfono de quien recibe | Sol Flores, +56900000001 | Opcionales en despacho, por defecto se usan los del comprador |
| Dirección y comuna | Calle de Prueba 123, Ñuñoa | Obligatorios para despacho |
| Complemento, región y código postal | Depto. 4, Metropolitana | Opcionales |
| Fecha solicitada | 12/02/2027 | Siempre, tentativa. El 14/02/2027 es domingo |
| Una tarjeta para tu ramo | Gracias por hacer más bonitos mis días. Con amor, Ana. | Opcional, hasta 400 caracteres |

Pulsa **Guardar datos**. Puedes comprar como invitado en este recorrido. Los datos se guardan en el carrito de Medusa, en `email`, `shipping_address` y `metadata.neni_checkout`. El descuento y el total los calcula Medusa. En desarrollo, entra a **Guía del taller → Consultar simulación** para ver el último carrito guardado con ese correo ficticio. Usa solo datos de prueba. El carrito no constituye una venta, no confirma la fecha ni reserva insumos.

Con el backend activo, `pnpm neni:test:store --lab` prueba aplicación y retiro del cupón durante la campaña sobre un carrito de prueba. Fuera de la campaña usa `pnpm neni:test:store`. Ambos comprueban que se impide cobrar y completar pedidos.

## Criterio fotográfico

Se revisaron las 29 fotos originales de los 17 ramos. Las cinco copias WebP sin pérdida están en [products/estudio](../apps/storefront/public/images/products/estudio). Los JPEG originales se conservan en la carpeta superior.

| Tomas | Decisión |
| --- | --- |
| Girasoles 1 y 2 | Sustituir la pared, piso, zócalo y objetos ajenos. Centrar el ramo y conservar el lazo y los tallos. |
| Rosas rojas de cinco varas | Limpiar marcas en la pared. Mantener un marco cuadrado para respetar el brazo que llega al borde. |
| Rosas rosadas con eucalipto y Tulipanes | Aclarar la pared y extender los costados. En Tulipanes también se prolongó la manga en el margen nuevo. |
| Borgoña y Pink Neni 2 | Conservar por ahora. El follaje fino y las transparencias del envoltorio hacen más delicada la separación. |
| Alegra 2 y 3, Cucu Mix 1, 4 y 5, Jardín Mix 1 a 3 | Conservar la escala y la luz de exteriores. |
| 12 Rosas, Alegra 1, Camille, Corona Real, Cucu Mix 2 y 3, Der Kuss, Love Bomb, Musa, Ophelia 1 a 3, Pink Neni 1 y Silvestre Atardecer | Conservar los fondos ya compuestos. |

Se generó una sola placa vacía de estudio con luz lateral difusa, tonos marfil y durazno y una sombra suave fuera del producto. Se combinó una segmentación U²-Net pequeña con máscaras de protección revisadas a mano. El montaje conserva las muestras RGB del original en el interior protegido. La verificación tras decodificar los cinco WebP comparó 1.361.766 píxeles de esa zona. El borde suavizado de la máscara no forma parte de esa cifra. Es una comprobación del montaje, no una garantía de segmentación perfecta.

La galería usa el margen extra de las tomas de estudio. Las fotos verticales que se suban en el futuro se presentan enteras en la ficha, con una extensión desenfocada de su propia foto detrás. Para que también luzcan bien en la tarjeta, deja aire por los cuatro lados y centra las flores al fotografiar.
