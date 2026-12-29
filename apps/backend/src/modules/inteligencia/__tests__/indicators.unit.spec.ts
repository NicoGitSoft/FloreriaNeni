import { randomUUID } from "node:crypto"
import { batch } from "../events"
import { behavior, ratio, type Touch } from "../behavior"
import { previous, range } from "../period"
import { lineTotals, salesMetrics } from "../sales"

const session = randomUUID()
const sample = {
  v: 1,
  id: randomUUID(),
  session,
  seq: 1,
  at: Date.now(),
  device: "mobile",
  source: "direct",
  detail: { kind: "cart" },
}
const valid = (...events: unknown[]) => batch.safeParse({ events }).success
const period = range("2026-09-05", "2026-09-07")

describe("Señales voluntarias", () => {
  it("rechaza identificadores adicionales, reloj, desorden y lote excesivo", () => {
    expect(valid(sample)).toBe(true)
    expect(valid({ ...sample, ip: "127.0.0.1" })).toBe(false)
    expect(valid({ ...sample, at: Date.now() - 601000 })).toBe(false)
    expect(valid({ ...sample, at: Date.now() + 35000 })).toBe(false)
    expect(valid(sample, sample)).toBe(false)
    expect(valid(...Array.from({ length: 17 }, (_, i) => ({ ...sample, seq: i + 1 })))).toBe(false)
  })
  it.each([
    { kind: "payment" },
    { kind: "stock" },
    { kind: "purchase" },
    { kind: "search", results: "none", text: "rosa" },
    { kind: "open", product: "https://sitio.cl" },
    { kind: "cart", amount: 1 },
    { kind: "cart", product: "pink-neni" },
  ])("descarta %j", (detail) => {
    expect(valid({ ...sample, detail })).toBe(false)
  })
  it("cuenta sesiones en orden, incluso al reordenar lotes, sin sumar errores", () => {
    const touches: Touch[] = []
    const add = (kind: string, detail: Touch["detail"] = {}, id: string = session) =>
      touches.push({
        kind,
        session_id: id,
        seq: touches.length + 1,
        source: "direct",
        product: "pink-neni",
        device: "mobile",
        detail,
      })
    add("expose", { ms: 1200 })
    add("open")
    add("expose", { ms: 1600 })
    add("open")
    add("photo", { mode: "first", index: 1, photo: "p" })
    add("photo", { mode: "auto", index: 1, photo: "p" })
    add("photo", { mode: "thumbnail", index: 1, photo: "p" })
    add("mutation", { action: "add", result: "network" })
    add("cart")
    add("mutation", { action: "add", result: "success" })
    add("cart")
    add("checkout")
    add("delivery", { result: "saved" })
    add("open", {}, "otra")
    add("mutation", { action: "add", result: "refused" }, "otra")
    const r = behavior(touches.reverse())
    expect(r.funnel.map((f) => f.ordered)).toEqual([2, 1, 1, 1, 1])
    expect(r.direct).toBe(1)
    expect(r.catalog[0]).toMatchObject({ addRate: 0.5, again: 1, openRate: 1, median: 2800 })
    expect(r.photos[0]).toMatchObject({ reach: 1, last: 1, manual: 1, repeats: 1, auto: 1 })
    expect(behavior(touches, "tulipanes").sessions).toBe(0)
    expect(ratio(0, 0)).toBeNull()
    const start = touches.find((t) => t.kind === "open")!
    const finish = touches.find((t) => t.detail.result === "success")!
    const expired = behavior([
      { ...start, seq: 1, occurred: new Date(1) },
      { ...finish, seq: 2, session_id: start.session_id, occurred: new Date(1800002) },
    ])
    expect(expired.sessions).toBe(2)
    expect(expired.funnel[1].ordered).toBe(0)
  })
})
describe("Ventas de producto en CLP", () => {
  it("compara días civiles al cambiar el horario chileno", () => {
    expect(previous(period)).toMatchObject({ from: "2026-09-02", to: "2026-09-04", days: 3 })
    expect(previous(range("2026-04-04", "2026-04-05")).days).toBe(2)
  })
  it("separa las devoluciones de los reembolsos y exige costos conciliados", () => {
    expect(lineTotals(2, 12000, 4000, 1)).toEqual({ net: 10000, reversed: 10000 })
    const l = {
      id: "o1",
      day: period.from,
      status: "pending",
      price: "12000",
      discount: "4000",
      qty: "2",
      returned: "1",
      title: "Pink Neni",
      handle: "pink-neni",
      captured: "20000",
      refunded: "10000",
      inclusive: true,
      codes: ["AMOR10"],
      customer: null,
      costs: null,
    }
    const m = salesMetrics(
      [l, { ...l, id: "o2", status: "canceled", captured: "0", refunded: "0" }],
      period,
      false,
    )
    expect(m).toMatchObject({
      count: 1,
      cancelled: 1,
      net: 10000,
      ticket: 10000,
      refunded: 10000,
      contribution: null,
      buyers: 0,
    })
    expect(salesMetrics([{ ...l, costs: [3000, 500, 1000, 200, 0] }], period, true)).toMatchObject({
      contribution: 5300,
      captured: null,
    })
    expect(salesMetrics([], period, false)).toMatchObject({ net: null, ticket: null, count: 0, segments: [] })
  })
})
