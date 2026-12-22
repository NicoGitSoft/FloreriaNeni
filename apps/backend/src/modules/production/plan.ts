import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"

const label = z.string().trim().min(1).max(80)
const count = z.number().int().min(0).max(100000)
const positive = count.min(1)
const ingredient = z.object({ sku: label, units: positive }).strict()

// A snapshot of one workshop day. Stock excludes commitments outside this list.
export const planSchema = z.object({
  date: z.iso.date(),
  committedMinutes: count.default(0),
  materials: z.array(z.object({
    sku: label, unit: label, stock: count, pack: positive,
    lossPercent: z.number().int().min(0).max(99),
    packCLP: count.max(10000000),
    waste: z.array(z.object({ units: positive, reason: label }).strict()).max(50).default([]),
  }).strict()).min(1).max(250),
  recipes: z.array(z.object({
    handle: label, minutes: positive, dailyLimit: positive.default(3),
    committedUnits: count.default(0),
    ingredients: z.array(ingredient).min(1).max(100),
  }).strict()).min(1).max(100),
  orders: z.array(z.object({
    ref: label, time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    method: z.enum(["pickup", "delivery"]), zone: label,
    items: z.array(z.object({ handle: label, qty: positive.max(100) }).strict()).min(1).max(30),
  }).strict()).min(1).max(100),
}).strict()

function unique<T>(rows: T[], key: (item: T) => string) {
  const map = new Map(rows.map(row => [key(row), row]))
  if (map.size !== rows.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Hay referencias duplicadas. Revisa materiales, recetas y pedidos.")
  return map
}

export function planDay(raw: unknown, now = new Date()) {
  const input = planSchema.parse(raw)
  const materials = unique(input.materials, m => m.sku)
  const recipes = unique(input.recipes, r => r.handle)
  unique(input.orders, o => o.ref)
  for (const recipe of recipes.values()) {
    unique(recipe.ingredients, i => i.sku)
    for (const item of recipe.ingredients) {
      if (!materials.has(item.sku)) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Falta material " + item.sku)
    }
  }

  const issues: string[] = []
  const format = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  })
  const [today, time] = format.format(now).split(" ")
  if (input.date < today) issues.push("La jornada ya pasó.")
  if (new Date(input.date).getUTCDay() === 0) issues.push("Domingo sin producción habitual.")
  if (input.date === today && time >= "14:00") issues.push("La recepción normal de hoy cerró a las 14:00.")

  const demand = new Map<string, number>()
  const totals = new Map<string, number>()
  const itinerary = input.orders.sort((a, b) => a.time.localeCompare(b.time)).map(order => {
    let minutes = 0
    const packing = new Map<string, number>()
    for (const { handle, qty } of order.items) {
      const recipe = recipes.get(handle)
      if (!recipe) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Falta receta de " + handle)
      totals.set(handle, (totals.get(handle) ?? 0) + qty)
      minutes += recipe.minutes * qty
      for (const { sku, units } of recipe.ingredients) {
        demand.set(sku, (demand.get(sku) ?? 0) + units * qty)
        packing.set(sku, (packing.get(sku) ?? 0) + units * qty)
      }
    }
    return { ...order, minutes, packing: [...packing].map(([sku, units]) => ({ sku, units })) }
  })
  for (const [handle, qty] of totals) {
    const recipe = recipes.get(handle)!
    if (qty + recipe.committedUnits > recipe.dailyLimit) issues.push("Cupo excedido para " + handle)
  }

  const supplies = input.materials.map(material => {
    const { sku, stock, pack, packCLP, lossPercent } = material
    const wasteUnits = material.waste.reduce((sum, record) => sum + record.units, 0)
    if (wasteUnits > stock) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Merma superior al stock de " + sku)
    const available = stock - wasteUnits
    const needed = demand.get(sku) ?? 0
    const missing = Math.max(0, needed - available)
    const yieldPerPack = Math.floor(pack * (100 - lossPercent) / 100)
    if (!yieldPerPack) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Rendimiento insuficiente de " + sku)
    const packs = Math.ceil(missing / yieldPerPack)
    const costCLP = packs * packCLP
    if (!Number.isSafeInteger(costCLP)) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Costo fuera de rango")
    return { ...material, needed, available, missing, yieldPerPack, packs, costCLP,
      wasteUnits, wasteCLP: Math.round(wasteUnits * packCLP / pack),
      remaining: available + packs * yieldPerPack - needed }
  })
  const shopping = supplies.some(item => item.missing > 0)
  if (shopping && input.date === today) issues.push("Para hoy solo se admite stock físico. No contar la compra proyectada.")
  const capacity = shopping ? 90 : 180
  const minutes = itinerary.reduce((sum, item) => sum + item.minutes, input.committedMinutes)
  if (minutes > capacity) issues.push("Faltan " + (minutes - capacity) + " minutos de taller.")
  const budgetCLP = supplies.reduce((sum, item) => sum + item.costCLP, 0)
  if (!Number.isSafeInteger(budgetCLP)) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Presupuesto fuera de rango")
  return { date: input.date, minutes, capacity, budgetCLP, issues, supplies, itinerary }
}
