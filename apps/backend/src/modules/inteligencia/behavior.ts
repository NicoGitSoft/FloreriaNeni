import type { DB } from "./events"
import type { Range } from "./period"

export type Touch = {
  session_id: string
  seq: number
  occurred?: Date
  kind: string
  product: string
  device: string
  source: string
  detail: {
    action?: string
    result?: string
    empty?: boolean
    method?: string
    photo?: string
    mode?: string
    index?: number
    edition?: string
    ms?: number
    row?: number
    col?: number
    sort?: string
    filtered?: boolean
    results?: string
    depth?: number
    section?: string
    back?: boolean
  }
}
export const ratio = (n: number, base: number) => (base > 0 ? n / base : null)
function median(values: number[]) {
  const sorted = values.sort((a, b) => a - b)
  const i = Math.floor(sorted.length / 2)
  return sorted.length ? (sorted[i] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2 : null
}
function group<T>(rows: T[], key: (e: T) => string) {
  const map = new Map<string, T[]>()
  for (const row of rows) {
    const k = key(row)
    if (!map.has(k)) map.set(k, [])
    map.get(k)!.push(row)
  }
  return map
}
const sessions = (rows: Touch[]) => group(rows, (e) => e.session_id)
const added = (e: Touch) =>
  e.kind === "mutation" && e.detail.action === "add" && e.detail.result === "success"
const stage = (e: Touch) =>
  added(e) ? "add" : e.kind === "delivery" && e.detail.result === "saved" ? "saved" : e.kind
const steps = ["open", "add", "cart", "checkout", "saved"]
export function behavior(input: Touch[], product?: string) {
  // Para un producto se mantiene el contexto general de su sesión. No asociar
  // conversiones del sitio completo a una foto o a un dispositivo.
  // Verifica el vencimiento también en el servidor. Una secuencia con reloj
  // regresivo abre otro tramo y no puede completar pasos anteriores.
  const bySession = [...sessions(input).values()]
    .flatMap((events) => {
      const spans: Touch[][] = [[]]
      let last = 0
      for (const e of events.sort((a, b) => a.seq - b.seq)) {
        const now = e.occurred ? new Date(e.occurred).getTime() : 0
        if (last && (now < last || now - last > 1800000)) spans.push([])
        spans[spans.length - 1].push({ ...e, session_id: e.session_id + "/" + spans.length })
        last = now
      }
      return spans
    })
    .filter((s) => !product || s.some((e) => e.product === product))
    .map((s) => s.filter((e) => !product || e.product === product || (!e.product && e.kind !== "mutation")))
  const all = bySession.flat()
  const funnel = steps.map((key) => ({ key, ordered: 0, any: 0 }))
  let direct = 0,
    substitutions = 0,
    returns = 0,
    emptied = 0,
    recovered = 0
  for (const events of bySession) {
    let next = 0,
      removed = "",
      empty = false,
      atCart = false
    const seen = new Set<string>()
    for (const e of events) {
      const key = stage(e)
      if (key === steps[next]) funnel[next++].ordered++
      if (key === "cart" && !seen.has("cart") && !seen.has("add")) direct++
      if (key === "cart") atCart = true
      if (key === "open" && atCart) {
        returns++
        atCart = false
      }
      if (key === "mutation" && e.detail.action === "remove" && e.detail.result === "success") {
        removed = e.product
        if (e.detail.empty) empty = true
      }
      if (added(e)) {
        if (removed && e.product && removed !== e.product) substitutions++
        if (empty) recovered++
        removed = ""
        empty = false
      }
      seen.add(key)
    }
    if (events.some((e) => e.detail.empty)) emptied++
    for (const step of funnel) if (seen.has(step.key)) step.any++
  }
  const catalog = [
    ...group(
      all.filter((e) => e.product),
      (e) => e.product,
    ),
  ]
    .map(([product, events]) => {
      const visits = [...sessions(events).values()]
      const intervals = visits.map((s) => s.filter((e) => e.kind === "expose")).filter((a) => a.length)
      const openings = visits.filter((s) => s.some((e) => e.kind === "open"))
      const opensAfter = visits.filter((s) =>
        s.some((e) => e.kind === "open" && s.some((x) => x.kind === "expose" && x.seq < e.seq)),
      ).length
      const adds = openings.filter((s) =>
        s.some((e) => added(e) && s.some((x) => x.kind === "open" && x.seq < e.seq)),
      ).length
      return {
        product,
        exposed: intervals.length,
        againRate: ratio(intervals.filter((s) => s.length > 1).length, intervals.length),
        again: intervals.filter((s) => s.length > 1).length,
        median: median(intervals.map((s) => s.reduce((t, e) => t + (e.detail.ms ?? 0), 0))),
        opens: openings.length,
        opensAfter,
        add: adds,
        openRate: ratio(opensAfter, intervals.length),
        addRate: ratio(adds, openings.length),
      }
    })
    .sort((a, b) => b.exposed - a.exposed || b.opens - a.opens)
  const positions = [
    ...group(
      all.filter((e) => e.kind === "expose"),
      (e) => [e.product, e.device, e.detail.row, e.detail.col, e.detail.sort, e.detail.filtered].join("/"),
    ),
  ]
    .map(([, rows]) => {
      const { row, col, sort, filtered } = rows[0].detail
      return {
        row,
        col,
        sort,
        filtered,
        device: rows[0].device,
        product: rows[0].product,
        n: sessions(rows).size,
        ms: median(rows.map((e) => e.detail.ms!)),
      }
    })
    .sort((a, b) => a.row! - b.row! || a.col! - b.col!)
  const lastVisible = new Map<string, Touch>()
  for (const e of all) if (e.kind === "photo") lastVisible.set(e.session_id + ":" + e.product, e)
  const photos = [
    ...group(
      all.filter((e) => e.detail.photo),
      (e) => [e.product, e.detail.photo, e.detail.index].join("/"),
    ),
  ]
    .map(([, rows]) => {
      const { index, edition, photo } = rows[0].detail
      const visible = rows.filter((e) => e.kind === "photo")
      const isManual = (e: Touch) => ["thumbnail", "arrow", "tap", "keyboard"].includes(e.detail.mode!)
      const manual = visible.filter(isManual)
      let repeats = 0
      for (const s of sessions(visible).values()) repeats += s.slice(1).filter(isManual).length
      return {
        product: rows[0].product,
        index,
        edition,
        photo,
        reach: sessions(visible).size,
        last: visible.filter((e) => lastVisible.get(e.session_id + ":" + e.product) === e).length,
        first: visible.filter((e) => e.detail.mode === "first").length,
        modes: ["thumbnail", "arrow", "tap", "keyboard"]
          .map((mode) => ({ mode, n: manual.filter((e) => e.detail.mode === mode).length }))
          .filter((m) => m.n),
        auto: visible.filter((e) => e.detail.mode === "auto").length,
        manual: manual.length,
        repeats,
        pauses: rows.length - visible.length,
        ms: median(visible.map((e) => e.detail.ms!)),
      }
    })
    .sort((a, b) => a.product.localeCompare(b.product) || a.index! - b.index!)
  const count = (kind: string, check: (e: Touch["detail"]) => boolean = () => true) =>
    all.filter((e) => e.kind === kind && check(e.detail)).length
  const scroll = [
    ...group(
      all.filter((e) => e.kind === "scroll"),
      (e) => e.detail.section!,
    ),
  ].map(([section, s]) => ({
    section,
    depth: median([...sessions(s).values()].map((g) => Math.max(...g.map((e) => e.detail.depth!)) * 10)),
    back: s.filter((e) => e.detail.back).length,
    pauses: s.filter((e) => e.detail.row).length,
  }))
  const actions = [
    ...group(
      all.filter((e) => ["delivery", "mutation", "search", "repeat"].includes(e.kind)),
      (e) =>
        [e.detail.action ?? e.detail.method ?? e.kind, e.detail.result ?? e.detail.results ?? e.kind].join(
          "/",
        ),
    ),
  ].map(([label, events]) => ({ label, n: events.length }))
  const sources = [...group(all, (e) => e.source)].map(([source, s]) => ({
    source,
    n: sessions(s).size,
    adds: sessions(s.filter(added)).size,
  }))
  return {
    sessions: bySession.length,
    funnel,
    direct,
    substitutions,
    returns,
    emptied,
    recovered,
    catalog,
    positions,
    photos,
    actions,
    scroll,
    sources,
    noResults: count("search", (d) => d.results === "none"),
    whatsapp: count("whatsapp"),
    back: count("scroll", (d) => !!d.back),
  }
}

export async function navigation(db: DB, range: Range, channel: string, device?: string, product?: string) {
  const q = db("neni_event").where({ channel }).whereRaw(range.sql("occurred"), range.params)
  if (device) q.where({ device })
  const limit = 30000
  const rows: Touch[] = await q
    .orderBy("occurred", "desc")
    .limit(limit + 1)
    .select("session_id", "occurred", "seq", "kind", "product", "device", "source", "detail")
  const totals = await db("neni_daily")
    .where({ channel })
    .whereBetween("day", range.params)
    .select(
      db.raw(`sum(n) filter(where kind='reject') as rejected,
      sum(n) filter(where kind<>'reject') as accepted,
      max(updated) filter(where kind<>'reject') as last,
      sum(delay_ms) / nullif(sum(n) filter(where kind<>'reject'),0) as latency`),
    )
    .first()
  return {
    ...behavior(rows.length > limit ? [] : rows, product),
    overflow: rows.length > limit,
    quality: {
      rejected: Number(totals.rejected ?? 0),
      accepted: Number(totals.accepted ?? 0),
      last: totals.last,
      latency: totals.latency === null ? null : Number(totals.latency),
    },
  }
}
