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

1. **Cambiar el fondo de un ramo incluido.** Abre Productos, selecciona cualquiera de los 17 ramos incluidos y baja a Fotografías de Neni. Alterna entre Mostrar las fotos originales y Volver a las fotos de estudio IA. Recarga la tienda. El ajuste se guarda en `metadata.fotos_originales`.
2. **Subir fotos propias.** En el producto, abre Medios y edita la galería. Sube las imágenes, ordena, elige la portada y guarda. La tienda muestra la portada una vez y las demás según su orden. Una galería o portada de Medusa reemplaza la selección incluida completa. Para volver a esa selección quita la portada y las imágenes asociadas al producto, previa copia de tus archivos. No necesitas ejecutar IA ni recompilar.
3. **Crear otro ramo.** En Productos, crea un borrador con título, descripción, identificador único, fotos y una variante con precio en CLP. Revisa existencias, perfil de envío y canal de venta **Neni Web**. Publica y recarga la tienda. Por ahora la tarjeta vende la primera variante y la consulta trae hasta 100 productos. Para más tamaños, usa ramos separados hasta incorporar el selector. Cargar una ficha tampoco define la receta del taller ni reserva materiales.
4. **Moderar.** En Reseñas → Publicadas verás los ejemplos de Usuario 1 en Pink Neni, Usuario 2 en Girasoles y Usuario 3 en Tulipanes. Puedes ocultarlos o recuperarlos desde Ocultas. Tanto los puntajes como los comentarios muestran la condición de prueba. El endpoint público excluye las filas de ejemplo en producción.
5. **Marketing.** En Promociones busca `AMOR10` para revisar o desactivar la promoción. Es manual, de tipo porcentaje aplicado al pedido, con una campaña de preventa. Cierra al comenzar el 13 de febrero de 2027 en Santiago (03:00 UTC). La fecha que el cliente desearía recibir el regalo no fija el descuento. El despacho se cotiza por separado.

Las fotos que subas con Medios en desarrollo viven en el almacenamiento de Medusa, fuera de Git. Respalda los archivos locales junto con PostgreSQL. Antes de una apertura pública conviene configurar almacenamiento persistente de objetos, retirar las promociones de ejemplo y separar las bases de laboratorio y producción.

## Producción, compras y merma

En la laptop abre [Producción e insumos](http://localhost:9000/app/produccion) en Medusa con tu cuenta del taller. Si ya tienes instalado el laboratorio anterior basta con actualizar la rama, levantar PostgreSQL y Redis, ejecutar `pnpm neni:insumos` y reiniciar `pnpm neni:dev`. Usa `pnpm neni:lab` si también quieres la campaña y las reseñas de ejemplo. No hay migración nueva para esta función.

Se crean 45 materiales simulados en el inventario nativo de **Taller Neni**. La primera carga genera saldos aleatorios. Las siguientes respetan incluso los ceros. Los saldos de la nube y la laptop son independientes. El comando inicializa el laboratorio local con el catálogo ya preparado. No crea pedidos, modifica precios de venta ni vincula estos materiales a variantes comerciales.

### Ensayo de cinco minutos

1. En **Inventario**, busca «rosa roja» y abre **Editar**. Comprueba la caja de 25 y el precio de $21.000. Si quieres reproducir el ejemplo en una base de prueba, usa **Recontar stock** para dejar 34 varas sin reserva y 0 % de merma prevista. Un recuento indica el nuevo total físico.
2. En **Planificar**, elige Love Bomb, pulsa **+ Otro ramo** y agrega 12 rosas. Con **Calcular lote** se suman las necesidades de ambos antes de redondear la compra. Abre **Ver receta asignada a cada ramo** para comprobar los colores y el envoltorio. Puedes imprimir la lista.
3. En la fila de rosa roja necesitas 52 varas. Con 34 libres faltan 18. Debes comprar una caja por $21.000. Tras armar los dos ramos sobrarán 7. Las 52 varas usadas valen $43.680. Las 40 rosas rosadas, papeles y cintas se calculan aparte. El total dependerá de tus existencias.
4. Pulsa **Recibir** solo cuando llegue la caja. Revisa la cantidad y el precio pagado por envase. El registro suma 25 y actualiza el precio de referencia. Si llegaron dos varas dañadas, registra una merma de dos e indica el motivo. Repite el cálculo. Ahora quedarían cinco rosas rojas.
5. Si tienes todos los materiales y vas a armar el lote hoy, usa **Registrar preparación → Confirmar descuento de stock** una sola vez. Medusa vuelve a comprobar el saldo, las reservas y la temporada. Si otra persona editó el inventario, actualiza y recalcula. No se descuenta material por simular ni se cobra al cliente.
6. En **Movimientos**, busca el material y comprueba entradas, mermas, ajustes y salidas. El historial de laboratorio conserva los últimos 100 movimientos por material, con hora de Santiago. Los cambios directos en otras pantallas de Medusa quedan fuera de esta bitácora.

### Cómo interpretar el resultado

- **Ramos posibles** indica cuántas unidades de cada receta se pueden armar por separado con el saldo libre, hasta 30. No sumes esas filas. Pueden competir por las mismas flores. Usa **Planificar** para una combinación concreta de hasta 30 unidades.
- **Temporada** permite editar el mes inicial y final de cada material. Un intervalo de septiembre a marzo incluye diciembre y enero. En invierno prueba Borgoña y Ophelia. En enero compara el bloqueo de Borgoña con el cambio a lisianthus en Ophelia. La vitrina del laboratorio muestra solo el aviso de temporada y Medusa revisa la fecha solicitada al guardar el carrito. No se publican las recetas, saldos ni costos. La simulación estacional se desactiva en producción.
- **Merma prevista** reduce el rendimiento esperado del próximo envase al entero inferior. De 25 varas con 10 % de merma se estiman 22 útiles. No se vuelve a aplicar al saldo físico. La **merma real** se registra por separado en la unidad indicada. Una unidad de wax es un sexto de mata y una de statice un octavo.
- **Costo de materiales** usa el precio por envase dividido por su contenido y la cantidad usada. **Inversión en compras** calcula los envases completos que faltan. Se priorizan los materiales disponibles y se distribuyen las sustituciones permitidas. El resultado es una propuesta de armado, sin garantía de precio mínimo entre proveedores. Si hay insumos fuera de temporada, los importes son parciales y el registro queda bloqueado.
- **Variaciones** se ajustan por lote en Musa, Der Kuss, Cucu Mix, Corona Real y Alegra. Para dos recetas con cantidades diferentes agrega dos líneas. La ficha base, los rangos y los materiales permitidos están en el [recetario interno](RECETAS_TALLER.md). Silvestre Atardecer está pendiente. Las cantidades sin confirmar están indicadas en las fichas.
- La fecha elegida proyecta la temporada sobre las existencias actuales. No crea reservas, pedidos de compra ni compromisos de entrega. Los pedidos de clientes todavía se incorporan manualmente al lote. La pantalla **Taller** conserva el simulador de horarios y cupos independiente.

### Rutina recomendada para el taller

Al recibir flores, anota envase, costo y descarte. Separa el material por fecha y usa primero lo que perderá frescura antes. Antes de ir al mercado consolida todos los pedidos de la jornada y guarda la lista impresa. Tras armar, confirma las salidas una sola vez. Al cierre reconcilia el conteo físico y revisa por qué se perdió material. Ajusta la merma prevista con los últimos registros de compra de cada variedad. Antes de vender con reservas automáticas faltan el seguimiento por lote y caducidad, el enlace con pedidos confirmados, la capacidad de trabajo y el control de cupos.

## Simular una compra sin cobrar

`pnpm neni:lab` es opcional. Requiere una base local, catálogo cargado y correos de pedidos desactivados. También ejecuta `pnpm neni:insumos`. Repetirlo conserva las existencias, el historial, la moderación y la promoción existentes. No crea usuarios, pedidos ni pagos. En una instalación fuera del plazo no se crea una campaña caducada.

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

Se conservaron los JPEG originales de los 17 ramos. Cada una de las 29 tomas tiene dos copias con el sufijo `_IA.webp`.

- [Estudio](../apps/storefront/public/images/products/estudio) contiene los archivos WebP sin pérdida para la foto seleccionada.
- [Vitrina](../apps/storefront/public/images/products/vitrina) contiene copias más livianas para las tarjetas, las miniaturas y las vistas previas.

Para las copias de estudio se generaron fondos vacíos en tonos marfil, rosa y durazno con luz lateral. Se separó cada ramo con BiRefNet y se revisaron las máscaras a mano. Se mantuvieron los brazos, envoltorios y lazos visibles y se prolongaron algunos bordes que terminaban en el límite de la toma. Se retiraron la calle de Cucu Mix y Jardín Mix, el texto de octubre de Pink Neni y el de diciembre de Alegra, entre otros fondos.

Se compararon los valores RGB de 12.746.875 píxeles opacos de las máscaras dentro del encuadre con los JPEG decodificados. Coincidieron en los 29 archivos de estudio. La comprobación excluye los bordes suavizados, los laterales añadidos y las copias comprimidas de vitrina.

### Cómo encuadrar una foto nueva

La ficha mantiene el mismo marco al cambiar de foto. Se centra la imagen y se recorta el excedente de los bordes para llenar el espacio. Cada copia de estudio tiene un encuadre individual que sitúa las flores en el centro y reserva espacio lateral para pantallas de distintas proporciones. En algunas tomas largas se ve menos tallo.

Al subir fotos desde Medusa, las imágenes propias tienen prioridad. La tienda aplica el encuadre automáticamente y conserva el fondo de la foto que subiste. Para lograr un resultado similar, prepara un lienzo de 1320 × 1000 px, centra la cabeza del ramo, deja margen en los cuatro lados y comprueba el recorte cuadrado. Revisa también la primera foto en el catálogo. El selector de originales permite recuperar el fondo y los textos anteriores de los productos incluidos.
