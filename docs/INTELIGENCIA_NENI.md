# Inteligencia de negocio · guía de Denise

En Medusa Admin entra a **Inteligencia de negocio** o abre [el panel local](http://localhost:9000/app/inteligencia) con una cuenta autorizada. También hay un enlace en **Guía del taller**. En el teléfono puedes desplazar las tablas hacia los lados. Todas las imágenes de esta guía corresponden a compras ficticias.

![Resumen con 13 pedidos de laboratorio](inteligencia/resumen.png)

[Ver en celular](inteligencia/movil.png) · [Catálogo y fotos](inteligencia/catalogo.png) · [Carrito y entrega](inteligencia/embudo.png)

## Cinco decisiones para la semana

| Pregunta | Dónde mirar | Qué hacer |
|---|---|---|
| ¿Qué ramo destacar? | Catálogo y fotos → Interés por ramo, luego Taller | Compara ramos en la misma pantalla, posición, orden y filtro. Revisa disponibilidad y contribución antes de destacarlos. |
| ¿Qué foto probar? | Secuencia de galería | Distingue una vuelta manual a la segunda foto de un avance automático. Si se repite el patrón, ensaya esa portada con el mismo precio. |
| ¿Dónde cuesta seguir? | Carrito y entrega | Revisa cuántas sesiones avanzaron en orden y las categorías de error. Reproduce los errores de validación o red. Un carrito vacío puede volver a llenarse. |
| ¿Qué compro? | Taller → Planificación de hoy | Revisa faltantes, envases enteros y costo de compra para una unidad. Para varias recetas, carga todas juntas en **Producción e insumos** y recalcula. |
| ¿Cuánto deja un ramo? | Ventas y clientes → Resultado por ramo | Compara venta neta y contribución. Si falta un costo, completa la conciliación antes de decidir un descuento. |

Selecciona **Hoy**, **7**, **28**, **90 días** o fechas personalizadas y pulsa **Actualizar**. Las tarjetas abren su detalle. Los días siguen el calendario de Santiago, con límite superior en el día siguiente y un período anterior de igual cantidad de días. Hoy puede estar incompleto. El máximo son 366 días. La hora del encabezado indica cuándo se generó la consulta. En Calidad se ve la última recepción del período.

**Cobertura**

El canal restringe todos los datos. El dispositivo filtra navegación. Un ramo filtra líneas de venta, recetas y sesiones que interactuaron con él. En estas sesiones se mantienen los pasos generales, por ejemplo abrir el carrito. El inventario de insumos, los carritos del servidor y la calidad corresponden al canal completo. Los pagos de órdenes con varios artículos no se prorratean al filtrar un ramo. Una sesión puede corresponder a alguien que vuelve con otra sesión. No sumes tasas entre filtros.

**Interpretación de la muestra**

Un cero con base indica que no hubo casos registrados. «Sin base suficiente» indica un divisor vacío. «Sin datos» puede indicar falta de ventas o de costos conciliados. «Sin integración» identifica una fuente que no está conectada. Con menos de 30 sesiones hay un aviso orientativo. Mira los conteos por ramo incluso si el total supera 30. No extrapoles a todas las visitas. Si se supera la retención, los totales diarios pueden tener más cobertura que los recorridos. Que no haya observaciones de navegación no prueba que nadie visitó la tienda.

## Qué mide el panel

### Catálogo y fotos

- El navegador observa tarjetas cargadas. La referencia inicial es 50 % durante 1 segundo seguido, ajustando el área al tamaño disponible cuando la tarjeta es más grande. El reloj monotónico se detiene con otra ventana modal encima, imagen sin cargar, pestaña oculta, pérdida de visibilidad, cambio de página o 30 segundos sin actividad. El tiempo mediano por ramo suma intervalos válidos por sesión antes de tomar la mediana. El mapa usa la mediana por intervalo.
- **Vuelven** divide las sesiones con más de un intervalo por las expuestas. Puede incluir la vuelta desde una ficha. **Aperturas** divide sesiones que abrieron después de una exposición por sesiones expuestas. **Agregan** divide sesiones con agregado exitoso después de abrir por sesiones que abrieron. Se cuentan una vez por ramo, sesión y canal. Una ficha abierta por enlace puede no tener exposición previa.
- La secuencia muestra posición, huella de recurso sin URL y edición solo por una convención identificable. Una foto cargada debe estar visible al menos 100 ms. El carrusel avanza cada 5,5 s si está reproduciéndose. Al volver a una pestaña se reanuda la duración sin agregar otra selección. Repetida significa volver voluntariamente a una imagen ya expuesta. El alcance cuenta sesiones, las selecciones cuentan acciones. El control actual no ofrece zoom observable. Visibilidad y duración no demuestran mirada, intención ni satisfacción.
- Profundidad máxima en décimos por sección y sesión, mediana entre sesiones, pausas tras 700 ms y retrocesos de más de 80 px. Tres pulsaciones en 1,4 s sobre una misma acción de paso único ameritan revisión. Se excluyen cantidades y galería. Las búsquedas se agrupan en 0, 1, 2 a 5 y más de 5 resultados. No se registra texto ni se inventan categorías de catálogo.

### Carrito, entrega y ventas

La secuencia es ficha → agregado confirmado por respuesta de Medusa → carrito → inicio de entrega → preferencia guardada. El embudo reconoce pasos en orden dentro del período y sesión, con vencimiento tras 30 minutos de inactividad. Muestra también entradas en cualquier orden. El navegador informa el resultado observado de la petición, una señal susceptible a bloqueos o falsificaciones. La tabla de carritos consulta el estado de Medusa por fecha de creación. **Una preferencia guardada o un clic a WhatsApp no es una venta**. El pago sigue bloqueado. No hay vínculo de sesión verificado a un pedido ni tasa de conversión a pago.

- Los intentos, éxitos y errores se cuentan por separado. Una sustitución es quitar y luego agregar otro ramo. El vaciado del recorrido y un nuevo agregado se diferencian del estado final del carrito. Un carrito sin pedido y con artículos está pendiente antes de 24 h y queda inactivo al cumplirse 24 h desde la última modificación del carrito o líneas. Se separan vacíos y convertidos. La recuperación tardía se aproxima por pedido al menos 24 h después del último cambio de línea, sin afirmar que hubo abandono. No hay tasa de abandono comercial mientras el flujo esté bloqueado.
- **Pedidos confirmados** cuenta órdenes CLP registradas en Medusa, pendientes o completadas, según su fecha de creación. Excluye borradores, canceladas y registros eliminados. Una orden registrada puede estar impaga. Se toma la versión vigente. Venta neta de producto = precio por cantidad menos ajustes de línea y parte proporcional de unidades devueltas recibidas. Sin despacho, se conserva el tratamiento de IVA de cada línea. Para conciliar, usa la misma base de IVA en los costos. Capturas y reembolsos se informan aparte por los pedidos del período. Un reembolso financiero no vuelve a descontar el producto devuelto. Ticket = venta neta / pedidos elegibles.
- **Contribución estimada** = neto menos materiales efectivamente consumidos, envoltorio, trabajo, comisión y despacho asumido. La tabla privada `neni_line_cost` recibe los totales CLP de cada línea con clave `order_id, item_id, version` y campos `materials, wrap, labor, fee, shipping`. Se exige conciliación de los cinco. Cero se informa solo si está confirmado. La versión nueva de una orden requiere una conciliación nueva. Aún no hay asignación automática de consumos, tarifas ni formulario de costos por pedido. En el laboratorio los carga el script de integración. Los envases recibidos son compras, consumir una fracción de un paquete tiene otro costo.
- La recompra usa cuentas compradoras de Medusa con al menos dos pedidos elegibles en el período. Se excluyen invitados y destinatarios. Recencia en días, frecuencia de órdenes y valor neto se muestran por grupo con al menos 28 días, 20 cuentas y 5 por grupo. Cohortes desde 56 días con iguales mínimos, agrupadas por mes de primera compra observada dentro del período y recompra en un mes posterior. Las últimas cohortes tienen menos tiempo para volver.
- Se diferencia la fuente declarada por `utm_source` de una venta con promoción. Solo una coincidencia única de código permitido permite atribuir el pedido. Sin coincidencia o con varias queda sin atribución única. No se infiere gasto diario ni rentabilidad sin inversión, período e ingresos conciliados.

### Taller

El taller actual usa insumos de laboratorio marcados `lab-1` en el canal **Neni Web**. Fuera del laboratorio se muestra sin integración. El plan usa las alternativas y temporadas de Producción, a la fecha de hoy. El máximo por ramo supone que se prepara solo ese diseño. Los ramos comparten insumos. La cobertura en días es existencia libre dividida por consumo medio diario registrado al preparar. La merma prevista reduce el rendimiento planificado. La merma real proviene de bajas registradas. La valorización sigue el precio por envase al mover el saldo, sin método contable de lotes FIFO. Hay campo opcional para código de lote al recibir. **Sin fecha de vencimiento registrada** hasta disponer de datos de vencimiento y trazabilidad por lote.

El libro `neni_stock_log` conserva por nivel y operación el movimiento, fecha, categoría, unidades, saldo, monto, costo unitario cuando se conoce, lote de recepción y composición de la preparación. El identificador agrupa todos los insumos de una preparación. El historial corto de 100 en metadata sigue siendo una vista rápida. Al instalar el disparador se copian los registros disponibles una vez con marca histórica. Los anteriores descartados son irrecuperables. Se conserva el monto conocido sin inventar un precio unitario. La revisión optimista, el bloqueo del taller, la clave única y el disparador dentro de la transacción de Inventory evitan aplicar dos veces una operación. Usa las acciones del taller para mover insumos. Los ajustes externos directos de Inventory carecen de ese contexto.

## Configuración técnica

Antes de activar medición, revisar la base legal, aviso y plazo de conservación. Usar una base y credenciales separadas por ambiente, canales autorizados y TLS. No registrar cuerpos, cabeceras sensibles ni cadenas de consulta en proxy o depuración. Los registros de acceso de infraestructura requieren su propia política. Los límites técnicos por IP usan en memoria una clave derivada con secreto aleatorio de proceso, sin IP en las tablas analíticas.

| Configuración | Valor inicial y alcance |
|---|---|
| `NENI_ANALYTICS_ENABLED` y `PUBLIC_NENI_ANALYTICS` | Ambas desactivadas. La primera permite recibir, la segunda compila la opción voluntaria de la tienda. Para el ensayo usar `true` en ambas y reiniciar Astro y Medusa. |
| `NENI_ANALYTICS_ENV` | `lab` requiere desarrollo y una base con sufijo `_lab` o `_test`. El entorno real rechaza esos sufijos. No reutilizar la misma base. |
| `NENI_ANALYTICS_OPERATORS` | IDs internos de usuarios Medusa separados por comas. Obligatorio en entorno real. Vacío en laboratorio permite a los administradores autenticados de esa base. |
| `NENI_ANALYTICS_CHANNELS` | Nombres permitidos separados por comas. Inicialmente `Neni Web`. Una clave publicable por un único canal. |
| `NENI_ANALYTICS_CAMPAIGNS` | Códigos separados por comas. Predeterminado `AMOR10`. |
| `PUBLIC_NENI_VISIBLE_RATIO`, `PUBLIC_NENI_VISIBLE_MS` | 0.5 y 1000. No configurar un intervalo mayor al vencimiento de actividad. |
| `NENI_ANALYTICS_DAYS`, `NENI_ANALYTICS_MONTHS` | 30 días de sesiones y 12 meses de agregados, entre 1 y 365 días y entre 1 y 36 meses. |

En la tienda, la opción está junto al catálogo y al final de la entrega. Se puede rechazar o retirar. El permiso se guarda localmente. Solo tras aceptar se crea un ID aleatorio efímero en la pestaña. Retirar cancela envíos pendientes y vacía la cola. Los eventos ya recibidos cumplen la retención. No se graban pantallas, movimientos individuales, teclas, datos de contacto, dedicatorias, credenciales del carrito ni URL. En un navegador sin contexto seguro la medición puede quedar inactiva.

`POST /store/neni/eventos` acepta versión 1, UUID, secuencia y atributos cerrados por evento. Configura el origen exacto en `STORE_CORS`. Al salir se usa fetch con keepalive, sin cookies ni referente y con clave publicable. Puede perderse un último envío si el navegador termina. Se agrupan hasta 12 por envío cada 3,5 s, con dos reintentos ante red, 429 o error de servidor, cola de hasta 48 y descarte a los 9 minutos. El servidor limita a 16 eventos, 12 KB y 90 peticiones por minuto por origen de red y proceso. Valida marcas entre 10 minutos atrás y 30 s adelante. PostgreSQL deduplica por canal e ID y por canal, sesión y secuencia. Se distingue recepción, hora declarada y duración monotónica. Los rechazos sin canal identificado o anteriores al controlador quedan fuera del recuento de lotes rechazados.

`GET /admin/neni/indicadores` requiere usuario autorizado. No permite acceso con clave publicable. Fechas `from` y `to` en formato AAAA-MM-DD, `channel` por ID, `device` y `product` por identificador de catálogo. Tope de 500 productos para elegir, 30.000 eventos y 10.000 líneas por período. Si se supera el límite pide acotar fechas. Tablas de ocho filas por página. Se guardan conteos diarios por canal, día, dispositivo, procedencia, producto y tipo, sin sesión. No se suman sesiones diarias para estimar usuarios únicos de un mes. Un trabajo Medusa programado a las 06:17 del servidor limpia únicamente `neni_event` y `neni_daily`. Revisar que el worker esté ejecutándose. Pedidos, conciliación, libro de existencias y obligaciones contables conservan su ciclo independiente. Monitoreo de VM y respaldos quedan fuera del panel. El [bot opcional](ORACLE_TELEGRAM_NENI.md) lee solo el resumen desde Medusa, sin credenciales en el navegador.

## Migrar, probar y volver atrás

Usa las [instrucciones de Oracle y Docker](ORACLE_TELEGRAM_NENI.md) en una VM. Para un entorno de desarrollo ya configurado, respalda antes de migrar, detén las escrituras y apunta `DATABASE_URL` al destino correcto. Usa los ejecutables de la versión bloqueada del proyecto. Desde la raíz ejecuta lo siguiente.

```bash
git switch v3.1
git pull --ff-only origin v3.1
pnpm install --frozen-lockfile
pnpm --filter @dtc/backend exec medusa db:migrate
pnpm neni:check
```

Las migraciones del módulo `neniInsights` agregan tablas e índices, un disparador del taller, conciliación y control de resúmenes. El disparador se instala una vez tras existir Inventory o al primer movimiento en una instalación nueva. Verifica la carga del inventario anterior antes de reabrir. Un despliegue normal no requiere sembrar productos. Para deshabilitar navegación, apaga ambas banderas, recompila y reinicia. Para detener resúmenes, desactiva la bandera de Telegram. En caso de reversión, detén escrituras y trabajos, conserva la copia previa, comprueba la última tanda en la tabla de migraciones, ejecuta `pnpm --filter @dtc/backend exec medusa db:rollback neniInsights` en la versión que conoce el módulo y comprueba qué migraciones quedaron aplicadas antes de volver a la imagen anterior. El comando revierte la última tanda del módulo. El descenso conserva los datos y desinstala el disparador al revertir la migración inicial. Evita escribir inventario desde la versión antigua. Para recuperar todo utiliza una copia probada. Mantén la limpieza de datos opcionales aunque desactives el módulo.

### Repetir la historia ficticia

El ensayo crea órdenes y mueve saldos deliberadamente. Requiere **otra base desechable**, local, llamada exactamente `neni_kpi_lab`, sin ventas reales ni conexiones de correo o pagos. No uses los archivos privados del servidor. Usa un entorno de trabajo separado y el PostgreSQL y Redis de desarrollo. Configura `DATABASE_URL` del backend con una cuenta de esa base, `NODE_ENV=development`, `NENI_ANALYTICS_ENV=lab`, `NENI_ANALYTICS_ENABLED=true`, `NENI_TELEGRAM_ENABLED=false` y `NENI_ORDER_EMAILS=false`. Configura `STORE_CORS=http://localhost:4423`, `ADMIN_CORS`, `AUTH_CORS` y `MEDUSA_BACKEND_URL` con `http://localhost:19151`. Usa secretos de laboratorio. La cuenta de operador es `denise-kpi@example.invalid` y una contraseña exclusiva guardada en `LAB_PASS`. Prepara la base vacía y crea ese operador con la CLI local en un equipo privado.

```bash
pnpm --filter @dtc/backend exec medusa db:migrate
pnpm neni:bootstrap
pnpm neni:insumos
pnpm --filter @dtc/backend exec medusa user -e denise-kpi@example.invalid -p "$LAB_PASS"
pnpm --filter @dtc/backend exec medusa exec ./src/scripts/test-inteligencia.ts
pnpm --filter @dtc/backend exec medusa exec ./src/scripts/telegram.ts
```

En el storefront de prueba define `PUBLIC_MEDUSA_BACKEND_URL=http://localhost:19151`, `PUBLIC_NENI_ANALYTICS=true` y la clave publicable del canal de prueba en `PUBLIC_MEDUSA_PUBLISHABLE_KEY`. En dos terminales separadas ejecuta los siguientes comandos, uno por terminal.

```bash
pnpm --filter @dtc/backend exec medusa develop --host 127.0.0.1 --port 19151
pnpm --filter @neni/storefront exec astro dev --host 127.0.0.1 --port 4423
```

La prueba del navegador requiere Python 3 con Playwright y Chromium en `/usr/bin/chromium`. Exporta en esa terminal los valores aislados de `DATABASE_URL`, `NENI_ANALYTICS_ENV=lab`, `LAB_PASS` y `LAB_KEY` (clave publicable de laboratorio). Las capturas quedan en la carpeta de ejecución. Para incluir vitrina, con el backend local encendido ejecuta `pnpm neni:vitrina`, sirve la carpeta `apps/storefront/dist-vitrina` mediante `python3 -m http.server 4424 --bind 127.0.0.1 -d apps/storefront/dist-vitrina` en otra terminal y exporta `KPI_VITRINA=1`.

```bash
PRUEBA_NENI="$PWD/scripts/neni-inteligencia-browser.py"
CARPETA_NENI=$(mktemp -d)
(cd "$CARPETA_NENI" && python3 "$PRUEBA_NENI")
pnpm --filter @dtc/backend exec medusa exec ./src/scripts/test-inteligencia.ts
bash scripts/neni-test-vm.sh
```

El segundo pase coteja PostgreSQL con el embudo. El último comando necesita Docker y el resultado del build normal en `apps/storefront/dist`. Valida Compose y sirve el HTML compilado en un contenedor Caddy temporal sin red externa. Para probar un servidor ARM real sigue el [procedimiento de puesta en marcha](ORACLE_TELEGRAM_NENI.md).

### Resultados del ensayo local

| Ensayo | Evidencia y alcance |
|---|---|
| Pink Neni, escritorio Chromium | Una sesión, una tarjeta de Pink Neni expuesta, una apertura, dos avances automáticos, una miniatura, pestaña oculta simulada y reanudación. Dos agregados correctos y un retiro del carrito, dos aperturas del carrito y una entrega guardada. Un paso por sesión en cada nivel del embudo. Ningún cobro. |
| Red y volumen | El servidor aceptó el primer lote y el navegador recibió un 503 simulado. Hubo 7 POST con 7.842 bytes de JSON en total, incluido el reintento. Quedaron 24 eventos únicos en la sesión, sin repetir el primer lote. Son cuerpos de solicitud, excluyen cabeceras, preflight y TLS. Otros recorridos pueden agruparse de manera diferente. |
| Privacidad y pantalla | Sin eventos al rechazar o retirar. Sin texto de tarjeta ni correo de prueba en eventos. En móvil emulado de 390 × 844 la API de señales se desconectó, el carrito siguió funcionando y se renovó la sesión vencida. La vitrina abrió Pink Neni sin solicitudes a Medusa. |
| Autorización | 401 al consultar sin sesión o solo con clave publicable. 403 para un canal ajeno u origen no permitido. 400 para un rango invertido o un evento de cobro. Datos sin ventas en el canal de control y sin mezcla con Neni Web. |
| Inventario | 102 operaciones conservadas, 100 en la ficha breve. Se verificaron conflicto de revisión, reversión al provocar un fallo en transacción, envases, stock compartido, merma y costo. Limpieza de eventos y agregados antiguos sin borrar órdenes. |
| Ventas | 13 pedidos ficticios independientes de la navegación, neto $530.000, ticket $40.769 y contribución simulada $158.750. Devolución, reembolso, cancelación y costos incompletos en pruebas unitarias. El servidor conserva también carritos de ensayos previos. Por eso sus totales pueden superar las sesiones con permiso. |
| Rendimiento | Una consulta interna de 28 días y período anterior, 13 consultas observadas por Knex, 116 ms de pared, 203,6 ms de CPU de proceso y 407 MiB de RSS total de Medusa en ese momento. La CPU incluye trabajo en otros hilos. No es memoria incremental, capacidad garantizada ni una medición en A1. No incluye autenticación HTTP ni descarga de recursos. |
| Tiempo y entrega | PostgreSQL verificó 25 horas el 4 de abril de 2026 y 23 el 6 de septiembre. Se probó la hora del bot en invierno y verano, un solo envío simulado concurrente, fallo y reintento manual. No se envió ningún mensaje real. |

## Cómo investigar el comportamiento sin prometer causalidad

| Fuente revisada | Qué se implementó y cómo comprobarlo |
|---|---|
| Dey, McIntyre y Sinha, CIKM 2026, [DOI](https://doi.org/10.1145/3799682.3840133) y [resumen de Amazon Science](https://www.amazon.science/publications/sequential-multimodal-evidence-optimization-for-product-media-ranking-in-e-commerce) | Sus resultados son estimaciones retrospectivas sujetas a sesgo de posición. Cambia de foto y vuelve manualmente. Verifica el alcance por orden y la columna «Última» por ramo y sesión. Puede ser la última recibida por cierre o corte del intervalo. No copies las mejoras porcentuales del estudio como pronóstico de Neni. |
| Lagun y colaboradores, SIGIR 2014, [visibilidad en búsqueda móvil](https://research.google/pubs/towards-better-measurement-of-attention-and-satisfaction-in-mobile-search/) | Compararon mirada y área visible con tareas controladas de búsqueda. Abre la ficha y espera. La tarjeta de fondo no debe sumar esos segundos. El umbral 50 % y 1 s es una hipótesis local, sin afirmar que alguien miró la imagen. |
| Tagliabue y colaboradores, SIGIR eCOM 2021, [sesiones de comercio electrónico](https://arxiv.org/abs/2104.09423) | El desafío separa eventos de producto, agregado y compra. Abre el carrito directamente y verifica que no complete los pasos anteriores. La sesión sirve para estudiar un recorrido sin construir un perfil personal permanente. |
| Joseph, 2025, [prepublicación sobre fricción](https://arxiv.org/abs/2512.20438) | Sus etiquetas se definen mediante reglas. Una búsqueda sin resultados, un retroceso o clics repetidos sugieren revisar la interfaz. Aumentar cantidades repetidamente no debe activar esta regla. No se infieren emociones. |
| [Medusa Admin UI Routes](https://docs.medusajs.com/learn/fundamentals/admin/ui-routes) y [convenciones de comercio electrónico](https://developers.google.com/analytics/devguides/collection/ga4/ecommerce) | Ruta privada con `defineRouteConfig`. Exposición, apertura, agregado, retiro e inicio de entrega se corresponden conceptualmente con `view_item_list`, `view_item`, `add_to_cart`, `remove_from_cart` y `begin_checkout`. No se carga Google Analytics ni se genera `purchase` al guardar. |

### Propuesta de ensayo de portada, todavía apagado

Con autorización previa, elige un ramo con dos portadas fieles al mismo producto. Asigna al azar 50/50 por sesión con permiso antes de presentar la tarjeta, mantén la variante y registra versión de foto y brazo. Conserva precio, pantalla comparable, posición, texto, disponibilidad, promociones y resto del orden. Evita cambiar varias cosas a la vez. No mezcles campañas excepcionales con semanas normales. Reparte o controla dispositivo y posición. Cuenta una vez por sesión elegible.

- La métrica principal es la proporción de sesiones expuestas que abren la ficha. Como métrica secundaria, registra el agregado exitoso tras apertura, y también por sesión expuesta para evitar sesgo de selección. Vigila tiempos de carga, fallas de imagen y de carrito, reclamos por representación y disponibilidad. Pausa ante un problema material.
- Ejemplo de planificación para comparar 10 % contra 15 %, prueba bilateral, 5 % de significación y 80 % de potencia. Con aproximación normal para dos proporciones independientes, `p̄=0,125` y `n≈(1,96√(2p̄(1−p̄))+0,842√(0,10×0,90+0,15×0,85))²/0,05²`. Redondear a **686 sesiones válidas por variante** como mínimo orientativo. Recalcular con piloto, pérdidas y visitas repetidas antes de iniciar. Fijar horizonte y regla de cierre sin detenerse por un resultado favorable temprano.
- Con cuatro o cinco pedidos semanales y una campaña extraordinaria de unos 150 pedidos no se conoce el número de exposiciones. Prioriza conteos, revisión de errores y pruebas cualitativas. No hay gasto de publicidad supuesto. Hasta tener volumen, no proclamar una foto ganadora.
