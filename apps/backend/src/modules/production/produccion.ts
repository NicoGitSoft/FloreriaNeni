import { z } from "@medusajs/framework/zod"
import { Allocation } from "./asignacion"
import {
  cone, garden, keys, recipes, tulips,
  type Ingredient, type Key, type Material, type Stock,
} from "./recetario"

const count = z.number().int().positive().max(30)
export const requestSchema = z.object({
  date: z.iso.date(),
  lines: z.array(z.object({
    handle: z.string().max(64), qty: count,
    options: z.record(z.string().max(32), count).default({}),
  }).strict()).min(1).max(16),
}).strict().refine(data => data.lines.reduce((n, l) => n + l.qty, 0) <= 30 &&
  data.lines.every(({ handle, options }) => Object.prototype.hasOwnProperty.call(recipes, handle) &&
    Object.entries(options).every(([key, value]) => recipes[handle].options?.some(o =>
      o.key === key && value >= o.min && value <= o.max))))
export type Batch = z.infer<typeof requestSchema>

export function inSeason({ from, to }: Material, month: number) {
  return from <= to ? month >= from && month <= to : month >= from || month <= to
}

export function yieldPerPack(m: Pick<Material, "pack" | "loss">) {
  return Math.floor(m.pack * (100 - m.loss) / 100)
}

function buy(m: Material, missing: number) {
  return Math.ceil(Math.max(0, missing) / yieldPerPack(m))
}

// Optimize across the batch. Greedy 4/3/3 could leave only 6/7/7 for the next two.
function tulipBatches(count: number, score: (units: number[]) => number) {
  const variants = [[4,3,3],[3,4,3],[3,3,4],[5,5,0],[5,0,5],[0,5,5]]
  const start = { totals: [0, 0, 0], splits: [] as number[][] }
  let states = new Map([["0,0", start]])
  for (let i = 0; i < count; i++) {
    const next = new Map<string, typeof start>()
    for (const { totals, splits } of states.values()) {
      for (const split of variants) {
        const updated = totals.map((n, j) => n + split[j])
        const key = updated[0] + "," + updated[1]
        if (!next.has(key)) next.set(key, { totals: updated, splits: [...splits, split] })
      }
    }
    states = next
  }
  let best: number[][] = [], min = Infinity
  for (const { totals, splits } of states.values()) {
    const value = score(totals)
    if (value < min) { best = splits; min = value }
  }
  return best
}

// Calculate from a fresh server snapshot. Physical stock never includes a projected purchase.
export function produce(stock: Stock, batch: Batch) {
  const month = Number(batch.date.slice(5, 7))
  const active = (k: Key) => inSeason(stock[k], month)
  const available = (k: Key) => Math.max(0, stock[k].stock - stock[k].reserved)
  const needed: Ingredient = {}
  const remaining = (k: Key) => available(k) - (needed[k] ?? 0)
  const blocked = new Set<string>()
  const bouquets = batch.lines.flatMap(line => Array.from({ length: line.qty }, () => ({
    ...line, recipe: recipes[line.handle], items: {} as Ingredient,
  })))
  type Bouquet = typeof bouquets[number]
  function add(b: Bouquet, k: Key, n: number) {
    if (!n) return
    if (!active(k)) blocked.add(stock[k].name)
    needed[k] = (needed[k] ?? 0) + n
    b.items[k] = (b.items[k] ?? 0) + n
  }

  for (const b of bouquets) {
    for (const key of Object.keys(b.recipe.fixed) as Key[]) {
      add(b, key, b.options[key] ?? b.recipe.fixed[key]!)
    }
  }

  // Keep whole substitutions together within each bouquet.
  for (const b of bouquets) {
    for (const c of b.recipe.choices ?? []) {
      if (!c.whole) continue
      const eligible = c.options.filter(active)
      const cost = (k: Key) => buy(stock[k], c.units - remaining(k)) * stock[k].price
      const key = eligible.find(k => remaining(k) >= c.units) ??
        eligible.sort((a, b) => cost(a) - cost(b))[0] ?? c.options[0]
      add(b, key, c.units)
    }
  }

  const mixed = bouquets.filter(b => b.recipe.mix === "tulips")
  if (mixed.length) {
    const splits = tulipBatches(mixed.length, units => units.reduce((score, n, i) => {
      const k = tulips[i]
      if (!n) return score
      if (!active(k)) return score + 1e12
      const missing = Math.max(0, n - remaining(k))
      return score + buy(stock[k], missing) * stock[k].price + missing / 1000
    }, 0))
    splits.forEach((split, i) => split.forEach((n, j) => add(mixed[i], tulips[j], n)))
  }

  const flow = new Allocation()
  const sources = new Map<Key, number>()
  const allocations: (() => void)[] = []
  const slots: (() => void)[] = []
  function material(k: Key) {
    if (!sources.has(k)) {
      const node = flow.node()
      sources.set(k, node)
      flow.link(flow.source, node, Math.max(0, remaining(k)))
      // An extra purchased unit is always more expensive than rearranging stems in stock.
      flow.link(flow.source, node, 1000, 100000 + Math.min(5000, Math.round(stock[k].price / yieldPerPack(stock[k]))))
    }
    return sources.get(k)!
  }
  function slot(units: number, label: string) {
    const target = flow.node()
    const used = flow.link(target, flow.sink, units)
    slots.push(() => { if (used() < units) blocked.add(label) })
    return target
  }
  function connect(b: Bouquet, candidates: Key[], target: number, limit: number) {
    for (const k of candidates.filter(active)) {
      const used = flow.link(material(k), target, limit)
      allocations.push(() => add(b, k, used()))
    }
  }
  for (const b of bouquets) {
    for (const c of b.recipe.choices ?? []) {
      if (c.whole) continue
      const n = b.recipe.mix === "cone" && c.options.includes("ruscus") ? b.options.ruscus ?? 2 : c.units
      connect(b, c.options, slot(n, c.options.map(k => stock[k].name).join(" o ")), n)
    }
    if (b.recipe.mix === "garden") {
      const extra = slot(10, "Flores para Jardín Mix")
      for (const group of garden) {
        const type = flow.node()
        connect(b, group, type, 10)
        flow.link(type, extra, 2)
        flow.link(type, extra, 8, 2)
      }
    }
    if (b.recipe.mix === "cone") {
      // Rose and chrysanthemum already count as two families. Four further
      // distinct families prevent five identical pairs, including across colors.
      const unique = slot(4, "Variedad para Cucu Mix")
      const extra = slot(3, "Flores para Cucu Mix")
      connect(b, ["cremon"], extra, 1)
      for (const group of cone) {
        const type = flow.node()
        connect(b, group, type, 2)
        const cap = flow.node()
        flow.link(type, cap, 1)
        flow.link(type, cap, 1, 1)
        flow.link(cap, unique, 1)
        flow.link(cap, extra, 2)
      }
    }
  }
  flow.run()
  slots.forEach(check => check())
  allocations.forEach(allocate => allocate())

  const rows = keys.filter(k => needed[k]).map(key => {
    const m = stock[key], units = needed[key]!, free = available(key)
    const missing = Math.max(0, units - free)
    const packs = active(key) ? buy(m, missing) : 0
    return { key, units, free, missing, packs, cost: packs * m.price, active: active(key),
      left: free + packs * yieldPerPack(m) - units, value: units * m.price / m.pack }
  })
  const budget = rows.reduce((sum, r) => sum + r.cost, 0)
  const value = Math.round(rows.reduce((sum, r) => sum + r.value, 0))
  return {
    rows, budget, value, blocked: [...blocked],
    ready: !blocked.size && rows.every(r => !r.missing),
    bouquets: bouquets.map(({ handle, items }) => ({ handle, items })),
  }
}

export function summary(stock: Stock, date: string) {
  return Object.entries(recipes).map(([handle, recipe]) => {
    const check = (qty: number) => produce(stock, { date, lines: [{ handle, qty, options: {} }] })
    const first = check(1)
    let low = 0, high = 30
    while (low < high) {
      const mid = Math.ceil((low + high) / 2)
      if (check(mid).ready) low = mid
      else high = mid - 1
    }
    return { handle, ...recipe, available: low, value: first.value, budget: first.budget, blocked: first.blocked }
  })
}
