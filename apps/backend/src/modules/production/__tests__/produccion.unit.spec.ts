import { cone, keys, recipes, supplies, type Stock } from "../recetario"
import { inSeason, produce, requestSchema, summary, type Batch } from "../produccion"

function fixture(quantity = 100) {
  return Object.fromEntries(keys.map(key => [key, {
    ...supplies[key], stock: quantity, reserved: 0, key, loss: 0,
  }])) as Stock
}

const date = "2027-06-01"
const line = (handle: string, qty = 1) => ({ handle, qty, options: {} })
const plan = (stock: Stock, ...lines: Batch["lines"]) => produce(stock, { date, lines })

describe("Producción del taller", () => {
  it("tiene 16 recetas con cinta y mantiene pendiente Silvestre Atardecer", () => {
    const stock = fixture()
    expect(summary(stock, date)).toHaveLength(16)
    for (const handle of Object.keys(recipes)) {
      const order = plan(stock, line(handle))
      expect(order.ready).toBe(true)
      expect(order.bouquets[0].items).toMatchObject(handle === "love-bomb" ? { cintaR: 1, cintaP: 1 } : { cinta: 1 })
    }
    for (const handle of ["silvestre-atardecer", "__proto__", "toString"]) {
      expect(requestSchema.safeParse({ date, lines: [line(handle)] }).success).toBe(false)
    }
  })
  it("consolida el stock y descuenta reservas antes de redondear envases completos", () => {
    const stock = fixture()
    stock.roja.stock = 30
    stock.roja.reserved = 3
    const result = plan(stock, line("doce-rosas"), line("love-bomb"))
    expect(result.rows.find(r => r.key === "roja")).toMatchObject({
      units: 52, free: 27, missing: 25, packs: 1, cost: 21000, left: 0, value: 43680,
    })
    expect(stock.roja.stock).toBe(30)
    stock.roja.loss = 10
    expect(plan(stock, line("doce-rosas"), line("love-bomb")).budget).toBe(42000)
  })
  it("presupuesta una mata por seis sextos y por ocho octavos sin redondear cada ramo", () => {
    const stock = fixture()
    stock.wax.stock = stock.statice.stock = 0
    const rows = plan(stock, line("camille", 7)).rows
    expect(rows.find(r => r.key === "wax")).toMatchObject({ packs: 2, left: 5, cost: 20000 })
    expect(rows.find(r => r.key === "statice")).toMatchObject({ packs: 1, left: 1 })
  })
  it("combina colores de tulipanes para todo el lote", () => {
    const stock = fixture(0)
    stock.cinta.stock = 5
    stock.tulipanR.stock = 10
    expect(plan(stock, line("tulipanes")).ready).toBe(false)
    stock.tulipanB.stock = 10
    expect(plan(stock, line("tulipanes", 2)).ready).toBe(true)
    stock.tulipanA.stock = 10
    expect(plan(stock, line("tulipanes", 3)).ready).toBe(true)
    expect(plan(stock, line("tulipanes")).bouquets[0].items).toMatchObject({ tulipanA: 3, tulipanR: 4, tulipanB: 3 })
  })
  it("respeta temporada cruzada, agotados y sustituciones completas", () => {
    const stock = fixture()
    expect([1,3,4,8,9,12].map(m => inSeason(stock.perrito, m))).toEqual([true,true,false,false,true,true])
    const order = produce(stock, { date: "2027-12-01", lines: [line("ophelia"), line("borgona")] })
    expect(order.blocked).toEqual(["Ranúnculo morado"])
    expect(order.ready).toBe(false)
    expect(order.bouquets[0].items.lisianthus).toBe(8)
    stock.mariposa.stock = 7
    expect(plan(stock, line("ophelia")).bouquets[0].items.lisianthus).toBe(8)
    stock.mariposa.stock = 8
    expect(plan(stock, line("ophelia")).bouquets[0].items.mariposa).toBe(8)
  })
  it("respeta el mínimo de variedad aun con varios colores de una especie", () => {
    const stock = fixture()
    const result = plan(stock, line("cucu-mix"), line("jardin-mix"))
    const [c, j] = result.bouquets.map(b => b.items)
    const total = (items: typeof c) => Object.values(items).reduce((sum, n) => sum + n, 0)
    expect(total(c)).toBe(13)
    expect(total(j)).toBe(33)
    expect(j.cremon).toBe(3)
    expect(c.cremon).toBeGreaterThanOrEqual(1)
    expect(c.cremon).toBeLessThanOrEqual(2)
    expect((c.roja ?? 0) + (c.rosada ?? 0) + (c.blanca ?? 0)).toBe(2)
    const counts = cone.map(group => group.reduce((n, k) => n + (c[k] ?? 0), 0))
    expect(Math.max(...counts)).toBeLessThanOrEqual(2)
    expect(counts.filter(Boolean).length).toBeGreaterThanOrEqual(4)
    for (const group of cone.slice(3)) for (const key of group) stock[key].stock = 0
    expect(plan(stock, line("cucu-mix")).ready).toBe(false)
  })
  it("no permite cambiar la base de un mix, cantidades negativas ni lotes excesivos", () => {
    for (const item of [line("tulipanes", -1), line("musa", 31), { ...line("cucu-mix"), options: { roja: 1 } }]) {
      expect(requestSchema.safeParse({ date, lines: [item] }).success).toBe(false)
    }
    const batch = requestSchema.parse({ date, lines: [{ ...line("der-kuss"), options: { girasol: 9 } }] })
    expect(produce(fixture(), batch).bouquets[0].items.girasol).toBe(9)
  })
})
