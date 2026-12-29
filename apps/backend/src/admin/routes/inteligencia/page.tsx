import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useEffect, useState, type ReactNode } from "react"
import type { Dashboard } from "../../../modules/inteligencia/panel"
import "./inteligencia.css"

export const config = defineRouteConfig({ label: "Inteligencia de negocio" })
const tabs = [
  "Resumen",
  "Catálogo y fotos",
  "Carrito y entrega",
  "Ventas y clientes",
  "Taller",
  "Calidad de datos",
]
const number = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 })
const money = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 })
const cash = (n?: number | null) => (n == null ? "Sin datos" : money.format(n))
const pct = (n?: number | null) => (n == null ? "Sin base suficiente" : number.format(n * 100) + " %")
const time = (value: string) =>
  new Date(value).toLocaleString("es-CL", {
    timeZone: "America/Santiago",
    dateStyle: "short",
    timeStyle: "short",
  })
const date = (v: string) => v.split("-").reverse().join("/")
const seconds = (n?: number | null) => (n == null ? "—" : number.format(n / 1000) + " s")
const names: Record<string, string> = {
  mobile: "Celular",
  desktop: "Escritorio",
  tablet: "Tableta",
  original: "Original",
  studio: "Estudio IA",
  unknown: "Sin identificar",
  catalog: "Catálogo",
  workshop: "Taller",
  contact: "Contacto",
  other: "Otro",
  direct: "Sin referencia",
  add: "Agregar",
  cart: "Carrito",
  checkout: "Inicio de entrega",
  saved: "Preferencia guardada",
  open: "Ficha",
  remove: "Quitar",
  update: "Cambiar cantidad",
  repeat: "Tres pulsaciones seguidas",
  save: "Guardar",
  refused: "Rechazo",
  network: "Red",
  validation: "Validación",
  unavailable: "Sin servicio",
  server: "Servidor",
  attempt: "Intento",
  success: "Éxito",
  pickup: "Retiro",
  delivery: "Despacho",
  search: "Búsqueda",
  none: "Sin resultados",
  one: "1",
  few: "Pocos",
  many: "Varios",
  thumbnail: "Miniatura",
  arrow: "Flecha",
  keyboard: "Teclado",
  tap: "Toque",
  asc: "Precio ↑",
  desc: "Precio ↓",
  price: "Precio",
  name: "Nombre",
  facebook: "Facebook",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  google: "Google",
}
const label = (key: string) => names[key] ?? key
function Table({
  title,
  head,
  rows,
  empty = "Sin datos para estos filtros",
}: {
  title: string
  head: string[]
  rows: ReactNode[][]
  empty?: string
}) {
  const [page, set] = useState(0)
  const p = Math.min(page, Math.max(0, Math.ceil(rows.length / 8) - 1))
  return (
    <section className="ni-box">
      <h3>{title}</h3>
      {!rows.length ? (
        <p>{empty}</p>
      ) : (
        <>
          <div tabIndex={0} className="ni-scroll">
            <table aria-label={title}>
              <thead>
                <tr>
                  {head.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(p * 8, p * 8 + 8).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) =>
                      j ? (
                        <td key={j}>{cell}</td>
                      ) : (
                        <th scope="row" key={j}>
                          {cell}
                        </th>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 8 && (
            <div className="ni-row">
              <button disabled={!p} onClick={() => set(p - 1)}>
                Anterior
              </button>
              <span>
                {p * 8 + 1} a {Math.min(p * 8 + 8, rows.length)} de {rows.length}
              </span>
              <button disabled={p * 8 + 8 >= rows.length} onClick={() => set(p + 1)}>
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
type Bars = [string, number][]
function BarsChart({ rows }: { rows: Bars }) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <div aria-hidden="true">
      {rows.map(([key, n], i) => (
        <div className="ni-bar" key={i}>
          <span>{key}</span>
          <div>
            <i style={{ width: (n * 100) / max + "%" }} />
          </div>
          <b>{n}</b>
        </div>
      ))}
    </div>
  )
}
function Summary({ d, go }: { d: Dashboard; go: (n: number) => void }) {
  const c = d.current.commerce,
    b = d.prior.commerce,
    s = d.shop,
    t = d.current.traffic
  const top = Math.max(1, ...c.daily.map((row) => row.net))
  const low = s?.recipes.filter((r) => !r.available)
  const metrics: [string, string, string, number][] = [
    ["Pedidos confirmados", String(c.count), "Antes · " + b.count, 3],
    ["Venta neta", cash(c.net), "Antes · " + cash(b.net), 3],
    ["Ticket promedio", c.count ? cash(c.ticket) : "Sin base suficiente", "Antes · " + cash(b.ticket), 3],
    [
      "Contribución estimada",
      cash(c.contribution),
      c.contribution == null ? "Faltan ventas o costos" : "Antes · " + cash(b.contribution),
      3,
    ],
    [
      "Compras de insumos",
      s ? cash(s.spent) : "Sin integración",
      s ? "Antes · " + cash(s.earlier.spent) : "Recepciones registradas",
      4,
    ],
    [
      "Merma registrada",
      s ? cash(s.waste) : "Sin integración",
      s ? "Antes · " + cash(s.earlier.waste) : "Valorización del taller",
      4,
    ],
  ]
  return (
    <>
      <div className="ni-metrics">
        {metrics.map(([title, value, hint, n]) => (
          <button key={title} onClick={() => go(n)}>
            <span>
              {title}
              <span aria-hidden="true"> ↗</span>
            </span>
            <b>{value}</b>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      <div className="ni-split">
        <section className="ni-box">
          <h3>Venta diaria de productos</h3>
          {!c.count ? (
            <p>Sin pedidos elegibles para graficar.</p>
          ) : (
            <>
              <p>CLP · máximo diario {cash(Math.max(...c.daily.map((row) => row.net)))}</p>
              <svg viewBox="0 0 560 148" width="100%" aria-hidden="true">
                {[10, 54, 98, 142].map((y) => (
                  <path d={"M0 " + y + "h560"} stroke="#e7e6de" key={y} />
                ))}
                {c.daily.map(({ day, net }, i) => {
                  const w = 560 / c.daily.length,
                    h = (net * 132) / top
                  return (
                    <rect
                      fill="#337567"
                      key={day}
                      x={(i + 0.12) * w}
                      y={142 - h}
                      width={0.76 * w}
                      height={h}
                      rx={Math.min(3, w * 0.15)}
                    />
                  )
                })}
              </svg>
              <div className="ni-row">
                {date(d.current.from)}
                <span>{date(d.current.to)}</span>
              </div>
              <details>
                <summary>Ver serie en tabla</summary>
                <Table
                  title="Serie diaria"
                  head={["Fecha", "Pedidos", "Neto"]}
                  rows={c.daily.map((r) => [date(r.day), r.orders, cash(r.net)])}
                />
              </details>
            </>
          )}
        </section>
        <section className="ni-box">
          <h3>Para revisar</h3>
          {!!low?.length && (
            <button onClick={() => go(4)}>{low.length} recetas sin disponibilidad hoy ↗</button>
          )}
          {!!t.noResults && <button onClick={() => go(2)}>{t.noResults} búsquedas sin resultados ↗</button>}
          {!!t.quality.rejected && (
            <button onClick={() => go(5)}>{t.quality.rejected} lotes rechazados ↗</button>
          )}
          {c.count > 0 && c.contribution === null && (
            <p>Completa los costos por línea antes de evaluar la rentabilidad.</p>
          )}
          <p>El pago web sigue bloqueado. Una preferencia guardada no acredita un pedido.</p>
          <button onClick={() => go(1)}>Revisar fotos y posiciones ↗</button>
        </section>
      </div>
      <p>
        Fuente · Órdenes CLP de Medusa y movimientos del taller. Abre cada tarjeta para ver su cálculo y
        cobertura.
      </p>
    </>
  )
}

function Detail({ d, tab }: { d: Dashboard; tab: number }) {
  const { traffic: t, commerce: c } = d.current,
    s = d.shop,
    cart = d.baskets
  const title = (handle: string) => d.products.find((p) => p.handle === handle)?.title ?? handle
  const base = (v: number | null, n: number, total: number) => pct(v) + " (" + n + "/" + total + ")"
  if (tab === 1)
    return (
      <>
        <p>
          Sesiones con permiso. Compara la misma posición, dispositivo y orden. Tiempo visible activo no mide
          mirada ni satisfacción. Cada reexposición cuenta un nuevo intervalo.
        </p>
        <Table
          title="Interés por ramo"
          head={[
            "Ramo",
            "Expuestas",
            "Tiempo mediano",
            "Vuelven",
            "Aperturas tras exposición",
            "Agregan tras abrir",
          ]}
          rows={t.catalog.map((r) => [
            title(r.product),
            r.exposed,
            seconds(r.median),
            base(r.againRate, r.again, r.exposed),
            base(r.openRate, r.opensAfter, r.exposed),
            base(r.addRate, r.add, r.opens),
          ])}
        />
        <Table
          title="Mapa de exposición"
          head={[
            "Fila · columna",
            "Ramo",
            "Pantalla",
            "Orden",
            "Filtro",
            "Sesiones",
            "Mediana por intervalo",
          ]}
          rows={t.positions.map((r) => [
            <strong
              className="ni-position"
              style={{ backgroundColor: "rgba(47,122,95," + Math.min(0.35, 0.05 + r.n * 0.015) + ")" }}
            >
              {r.row} · {r.col}
            </strong>,
            title(r.product),
            label(r.device),
            label(r.sort!),
            r.filtered ? "Sí" : "No",
            r.n,
            seconds(r.ms),
          ])}
        />
        <section className="ni-box">
          <h3>Sesiones que llegan a cada foto</h3>
          {t.photos.length ? (
            <BarsChart rows={t.photos.map((r) => [title(r.product) + " · " + r.index, r.reach])} />
          ) : (
            <p>Sin fotos observadas</p>
          )}
        </section>
        <Table
          title="Secuencia de galería"
          head={[
            "Ramo",
            "Orden",
            "Imagen",
            "Tipo",
            "Sesiones",
            "Última",
            "Iniciales",
            "Automáticas",
            "Manuales",
            "Repetidas manuales",
            "Pausas",
            "Mediana",
          ]}
          rows={t.photos.map((r) => [
            title(r.product),
            r.index,
            r.photo?.slice(0, 8),
            label(r.edition!),
            r.reach,
            r.last,
            r.first,
            r.auto,
            r.modes.map((m) => label(m.mode) + " × " + m.n).join(", ") || "0",
            r.repeats,
            r.pauses,
            seconds(r.ms),
          ])}
        />
        <p>
          La primera foto cuenta para alcance. Automáticas y manuales son exposiciones posteriores por tipo de
          interacción. «Última» cuenta la última imagen visible recibida por sesión y ramo. Puede ser el fin
          del período o de la medición. No indica por qué salió alguien. Zoom sin control observable.
        </p>
        <Table
          title="Desplazamiento por sección"
          head={["Sección", "Profundidad mediana", "Retrocesos", "Pausas en filas"]}
          rows={t.scroll.map((r) => [label(r.section), r.depth + " %", r.back, r.pauses])}
        />
      </>
    )
  if (tab === 2)
    return (
      <>
        <section className="ni-box">
          <h3>Camino a la entrega</h3>
          {t.sessions ? (
            <BarsChart rows={t.funnel.map((r) => [label(r.key), r.ordered])} />
          ) : (
            <p>Sin sesiones observadas</p>
          )}
          <p>
            Orden obligatorio dentro de la sesión. Una sesión termina tras 30 minutos de inactividad. Sin
            enlace verificado a pedido o pago. El checkout termina en la preferencia.
          </p>
        </section>
        <Table
          title="Embudo por sesiones"
          head={["Paso", "En orden", "En cualquier orden", "Sin pasos previos completos", "Antes en orden"]}
          rows={
            t.sessions
              ? t.funnel.map((r, i) => [
                  label(r.key),
                  r.ordered,
                  r.any,
                  r.any - r.ordered,
                  d.prior.traffic.sessions ? d.prior.traffic.funnel[i].ordered : "—",
                ])
              : []
          }
        />
        {!!t.sessions && (
          <p>
            Entradas directas al carrito {t.direct} · Regresos a ficha {t.returns} · Cambios de ramo{" "}
            {t.substitutions} · Vaciados {t.emptied} · Nuevos agregados tras vaciar {t.recovered} · Clics a
            WhatsApp {t.whatsapp} (venta desconocida)
          </p>
        )}
        <Table
          title="Resultados de acciones"
          head={["Acción", "Categoría", "Eventos"]}
          rows={t.actions.map((r) => [...r.label.split("/").map(label), r.n])}
        />
        <Table
          title="Carritos creados en Medusa · canal completo"
          head={["Estado", "Carritos"]}
          rows={[
            ["Con preferencia guardada", cart.preferences],
            ["Con artículos · menos de 24 h", cart.pending],
            ["Con artículos · sin actividad por 24 h", cart.stale],
            ["Vaciados", cart.empty],
            ["Con pedido", cart.converted],
            ["De ellos, pedido ≥24 h tras el último cambio de línea", cart.recovered],
          ]}
        />
        <p>
          Sin tasa de abandono mientras el pago está bloqueado. Quitar un ramo puede dejar otros en el
          carrito. La recuperación es una aproximación por fechas.
        </p>
      </>
    )
  if (tab === 3)
    return (
      <>
        <p>
          Pedidos registrados pendientes o completados, sin borradores ni cancelados. Neto por línea vigente
          menos descuentos y devoluciones proporcionales. Sin despacho ni IVA adicional. {c.taxIncluded} de{" "}
          {c.lines} líneas incluyen impuesto. Ticket = neto / {c.count} pedidos elegibles.
        </p>
        <Table
          title="Resultado por ramo · CLP"
          head={["Ramo", "Unidades", "Descuentos", "Reversos", "Neto", "Costos", "Contribución"]}
          rows={c.items.map((r) => [
            r.title,
            r.units,
            cash(r.discount),
            cash(r.reversed),
            cash(r.net),
            cash(r.cost),
            cash(r.contribution),
          ])}
        />
        <p>
          Contribución = neto menos materiales consumidos, envoltorio, trabajo, comisión y despacho asumido.
          Se exige conciliación de los cinco componentes por línea. Cancelados {c.cancelled} · Capturas{" "}
          {cash(c.captured)} · Reembolsos {cash(c.refunded)} (solo pedido completo).
        </p>
        <Table
          title="Descuentos aplicados"
          head={["Código", "Pedidos"]}
          rows={c.coupons.map((r) => [r.code, r.n])}
        />
        <Table
          title="Atribución por código permitido"
          head={["Campaña", "Pedidos", "Neto atribuido"]}
          rows={c.attribution.map((r) => [r.code, r.orders, cash(r.net)])}
        />
        <Table
          title={"Clientes · recompra de " + c.repeat + " de " + c.buyers + " cuentas"}
          head={["Segmento", "Cuentas", "Días desde compra", "Pedidos promedio", "Gasto promedio"]}
          rows={c.segments.map((r) => [
            r.label,
            r.n,
            number.format(r.recency),
            number.format(r.frequency),
            cash(r.value),
          ])}
          empty="Sin base suficiente para recencia, frecuencia y gasto. Mínimo 28 días, 20 cuentas y 5 por grupo."
        />
        <Table
          title="Cohortes por primera compra observada en el período"
          head={["Mes", "Cuentas", "Compraron otro mes posterior"]}
          rows={c.cohorts.map((r) => [r.month, r.n, r.later])}
          empty="Sin base suficiente. Mínimo 56 días y 20 cuentas, con 5 por grupo y un mes posterior observable."
        />
        <Table
          title="Procedencia declarada en la visita"
          head={["Origen", "Sesiones", "Con agregado"]}
          rows={t.sources.map((r) => [label(r.source), r.n, r.adds])}
        />
        <p>
          Sin rentabilidad de campaña hasta conciliar código, período, gasto e ingresos. Ninguna atribución
          por destinatario.
        </p>
      </>
    )
  if (tab === 4)
    return !s ? (
      <p>Sin integración de inventario para este canal y entorno.</p>
    ) : (
      <>
        <p>
          Existencias de hoy y planes independientes para un ramo. Los máximos comparten flores y no se suman.
          Usa Producción para cotizar juntos varios ramos. Sin fecha de vencimiento registrada.
        </p>
        <Table
          title="Planificación de hoy"
          head={["Ramo", "Costo receta", "Máximo", "Compra para uno", "Limitantes y envases"]}
          rows={s.recipes.map((r) => [
            r.title,
            cash(r.value),
            r.available,
            cash(r.budget),
            r.needs
              .map(
                (n) =>
                  n.name +
                  (n.available
                    ? " · faltan " + n.missing + " · envases " + n.packs
                    : " · fuera de temporada"),
              )
              .join(", ") || "Sin faltantes",
          ])}
        />
        <Table
          title="Inventario y ejecución"
          head={[
            "Insumo",
            "Físico",
            "Libre",
            "Por envase",
            "Consumo",
            "Días estimados",
            "Merma prevista",
            "Merma real",
            "Pérdida CLP",
            "Compras",
          ]}
          rows={s.items.map((r) => [
            r.name,
            r.stock + " " + r.unit,
            r.free,
            r.pack,
            r.used,
            r.days == null ? "Sin base" : number.format(r.days),
            r.loss + " %",
            r.waste,
            cash(r.amount),
            cash(r.spent),
          ])}
        />
        <p>
          {s.movements} movimientos en el período. Cobertura = libre / consumo diario observado. Importes
          estimados a costo del movimiento. El registro anterior pudo perder movimientos al superar 100 por
          insumo. {s.legacy ? "Incluye registros históricos recuperados." : ""}
        </p>
      </>
    )
  return (
    <>
      <Table
        title="Recepción del canal completo"
        head={["Indicador", "Actual", "Anterior"]}
        rows={[
          ["Eventos aceptados", t.quality.accepted, d.prior.traffic.quality.accepted],
          ["Lotes rechazados", t.quality.rejected, d.prior.traffic.quality.rejected],
          [
            "Última recepción",
            ...[t, d.prior.traffic].map((x) => (x.quality.last ? time(x.quality.last) : "Sin datos")),
          ],
          ["Demora media", ...[t, d.prior.traffic].map((x) => seconds(x.quality.latency))],
          ["Sesiones filtradas", t.sessions, d.prior.traffic.sessions],
        ]}
      />
      <p>
        Ingesta {d.enabled ? "habilitada" : "desactivada"}. Solo interacciones voluntarias recibidas. No
        incluye rechazos previos a identificar canal. Los bloqueos, el modo vitrina y la red pueden reducir
        cobertura. Sesiones por {d.days} días y agregados por {d.months} meses. El dispositivo solo filtra
        interacción. El producto conserva contexto de sesión. Ventas, capturas e inventario provienen del
        servidor.
      </p>
    </>
  )
}

const Intelligence = () => {
  const [tab, go] = useState(0)
  const [d, set] = useState<Dashboard>()
  const [query, apply] = useState("")
  const [preset, choose] = useState("28")
  const [error, fail] = useState("")
  const [busy, loading] = useState(true)
  const [revision, refresh] = useState(0)
  useEffect(() => {
    const abort = new AbortController()
    loading(true)
    fail("")
    fetch("/admin/neni/indicadores?" + query, { credentials: "include", signal: abort.signal })
      .then(async (r) => {
        if (!r.ok)
          throw new Error(
            r.status === 403 || r.status === 401
              ? "Sin acceso. Revisa la sesión y el permiso de operador."
              : "Revisa el canal y las fechas. El máximo es 366 días.",
          )
        set(await r.json())
      })
      .catch((e) => {
        if (!abort.signal.aborted) {
          set(undefined)
          fail(e.message)
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) loading(false)
      })
    return () => abort.abort()
  }, [query, revision])
  function filter(form: HTMLFormElement) {
    const q = new URLSearchParams()
    new FormData(form).forEach((v, k) => {
      if (v) q.set(k, String(v))
    })
    if (preset !== "custom" && d) {
      const from = new Date(d.today + "T12:00:00Z")
      from.setUTCDate(from.getUTCDate() + 1 - Number(preset))
      q.set("from", from.toISOString().slice(0, 10))
      q.set("to", d.today)
    }
    apply(q.toString())
    refresh((i) => i + 1)
  }
  return (
    <main className="ni">
      <header>
        <small>FLORERÍA NENI　 /　 {d?.lab ? "LABORATORIO" : "ADMINISTRACIÓN"}</small>
        <h1>Inteligencia de negocio</h1>
        {d && <span>Actualizado el {time(d.generated)} · Santiago de Chile</span>}
      </header>
      {error && (
        <div role="alert">
          {error}{" "}
          <button
            onClick={() => {
              apply("")
              choose("28")
              refresh((i) => i + 1)
            }}
          >
            Restablecer
          </button>
        </div>
      )}
      {busy && <p role="status">Consultando Medusa…</p>}
      {d && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              filter(e.currentTarget)
            }}
            key={d.channel}
          >
            <label>
              Período
              <select value={preset} onChange={(e) => choose(e.target.value)}>
                <option value="1">Hoy</option>
                {[7, 28, 90].map((v) => (
                  <option key={v} value={v}>
                    Últimos {v} días
                  </option>
                ))}
                <option value="custom">Personalizado</option>
              </select>
            </label>
            {preset === "custom" &&
              (["from", "to"] as const).map((k) => (
                <label key={k}>
                  {k === "from" ? "Desde" : "Hasta"}
                  <input required type="date" name={k} defaultValue={d.current[k]} max={d.today} />
                </label>
              ))}
            <label>
              Canal
              <select
                name="channel"
                defaultValue={d.channel}
                onChange={(e) => {
                  e.target.form!.querySelector<HTMLSelectElement>("[name=product]")!.value = ""
                }}
              >
                {d.channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dispositivo
              <select name="device" defaultValue={d.device}>
                <option value="">Todos</option>
                {["mobile", "tablet", "desktop"].map((k) => (
                  <option key={k} value={k}>
                    {label(k)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Ramo
              <select name="product" defaultValue={d.product}>
                <option value="">Todos</option>
                {d.products.map((p) => (
                  <option key={p.handle} value={p.handle}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            <button disabled={busy}>Actualizar</button>
          </form>
          <nav aria-label="Secciones de inteligencia">
            {tabs.map((v, i) => (
              <button aria-pressed={tab === i} onClick={() => go(i)} key={v}>
                {v}
              </button>
            ))}
          </nav>
          <div className="ni-row">
            <b>
              {date(d.current.from)} – {date(d.current.to)}
            </b>
            <span>
              Anterior · {date(d.prior.from)} – {date(d.prior.to)}
            </span>
          </div>
          {(d.current.traffic.sessions < 30 || d.prior.partial) && (
            <aside>
              {d.current.traffic.sessions < 30
                ? "Muestra pequeña · " + d.current.traffic.sessions + " sesiones. Prioriza conteos. "
                : ""}
              {d.prior.partial
                ? "La comparación de navegación excede la retención de " + d.days + " días."
                : ""}
            </aside>
          )}
          {[d.current, d.prior].some((p) => p.traffic.overflow || p.commerce.overflow) ? (
            <p>Demasiados registros. Acorta el período.</p>
          ) : tab ? (
            <Detail d={d} tab={tab} key={tab + query} />
          ) : (
            <Summary d={d} go={go} />
          )}
        </>
      )}
    </main>
  )
}

export default Intelligence
