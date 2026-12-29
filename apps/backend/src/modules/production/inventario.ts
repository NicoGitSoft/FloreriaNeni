import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { createHash } from "node:crypto"
import { keys, sku, supplies, type Key, type Stock, type Material } from "./recetario"
import { requestSchema, produce, yieldPerPack } from "./produccion"

const month = z.number().int().min(1).max(12)
const units = z.number().int().min(0).max(1000000)
const key = z.enum(keys as [Key, ...Key[]])
const reason = z.string().trim().min(1).max(120)
const config = z.object({
  price: z.number().int().positive().max(10000000),
  pack: z.number().int().min(1).max(10000), from: month, to: month,
  loss: z.number().int().min(0).max(99),
}).strict().refine(v => yieldPerPack(v) > 0)
const changes = z.discriminatedUnion("action", [
  z.object({ action: z.literal("config"), key, config }).strict(),
  z.object({ action: z.literal("count"), key, units, reason }).strict(),
  z.object({ action: z.literal("waste"), key, units: units.min(1), reason }).strict(),
  z.object({ action: z.literal("receive"), key, lot: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/).optional(), packs: units.min(1).max(1000), price: config.shape.price }).strict(),
  z.object({ action: z.literal("make"), batch: requestSchema }).strict(),
])
export const mutation = z.object({ revision: z.string().length(64), change: changes }).strict()
const movement = z.object({
  operation: z.string().optional(), date: z.string(), reason: z.string(), action: z.string(), delta: z.number(), balance: z.number(),
  amount: z.number(), actor: z.string(),
})
const settings = z.object({
  config: config.optional(), estimate: z.boolean().optional(),
  history: z.array(movement).default([]),
})

function invalid(message: string): never {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message)
}

export async function readStock(container: MedusaContainer) {
  const service = container.resolve(Modules.INVENTORY)
  const items = await service.listInventoryItems({ sku: keys.map(sku) }, { take: keys.length })
  if (!items.length) return null
  const locations = await container.resolve(Modules.STOCK_LOCATION).listStockLocations({ name: "Taller Neni" })
  if (locations.length !== 1 || items.length !== keys.length || items.some(i => i.metadata?.neni_taller !== "lab-1")) {
    invalid("Inventario incompleto. Revisa Taller Neni y ejecuta pnpm neni:insumos.")
  }
  const levels = await service.listInventoryLevels({
    location_id: locations[0].id, inventory_item_id: items.map(i => i.id),
  }, { take: keys.length })
  const records = keys.map(key => {
    const item = items.find(i => i.sku === sku(key))!
    const level = levels.find(l => l.inventory_item_id === item.id)
    if (!level) invalid("Falta el nivel de " + supplies[key].name)
    const data = settings.parse(level.metadata?.taller ?? {})
    const material: Material = {
      ...supplies[key], loss: 0, ...data.config, estimate: data.estimate ?? supplies[key].estimate,
      key, stock: units.parse(Number(level.stocked_quantity)), reserved: units.parse(Number(level.reserved_quantity)),
    }
    return { level, material, history: data.history }
  })
  const stock = Object.fromEntries(records.map(r => [r.material.key, r.material])) as Stock
  const history = records.flatMap(({ material, history }) => history.map(m => ({ ...m, key: material.key })))
    .sort((a, b) => b.date.localeCompare(a.date))
  const revision = createHash("sha256").update(JSON.stringify([stock, records.map(r => r.level.updated_at)])).digest("hex")
  return { records, stock, history, revision }
}

export async function changeStock(container: MedusaContainer, actor: string, input: z.infer<typeof mutation>) {
  return container.resolve(Modules.LOCKING).execute("neni-taller", async () => {
    const current = await readStock(container)
    if (!current || current.revision !== input.revision) return false
    // En una instalación en blanco Inventory puede migrar después de Inteligencia.
    const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
    await db.raw("select neni_install_stock_log()")
    const { change } = input
    const operation = createHash("sha256").update(JSON.stringify(input)).digest("hex")
    const date = new Date().toISOString()
    const consumed = new Map<Key, number>()
    if (change.action === "make") {
      const plan = produce(current.stock, change.batch)
      if (!plan.ready) invalid("Faltan materiales o hay flores fuera de temporada.")
      for (const row of plan.rows) consumed.set(row.key, row.units)
    }
    const updates = current.records.flatMap(({ level, material: m, history }) => {
      let delta = 0, reason = "", amount = 0
      if (change.action === "make") {
        if (!consumed.has(m.key)) return []
        delta = -consumed.get(m.key)!
        reason = change.batch.lines.map(line => line.qty + " × " + line.handle).join(", ")
      } else {
        if (change.key !== m.key) return []
        if (change.action === "config") {
          if (supplies[m.key].format === "mata" && change.config.pack !== supplies[m.key].pack) {
            invalid("Las matas se cuentan en porciones fijas.")
          }
          reason = "Ajuste de ficha · $" + m.price + " → $" + change.config.price
          if (change.config.price !== m.price) m.estimate = false
          Object.assign(m, change.config)
        } else if (change.action === "receive") {
          delta = change.packs * m.pack
          m.price = change.price
          m.estimate = false
          reason = "Ingreso de " + change.packs + " envase(s)"
        } else {
          delta = change.action === "count" ? change.units - m.stock : -change.units
          reason = change.reason
        }
      }
      const balance = m.stock + delta
      if (balance < m.reserved || balance > 1000000) invalid("El saldo no puede ser inferior a lo reservado ni exceder un millón.")
      amount = Math.round(Math.abs(delta) * m.price / m.pack)
      const { price, pack, from, to, loss, estimate } = m
      const record = {
        operation, previous: history[0]?.operation ?? "", sku: sku(m.key), unitCost: price / pack,
        estimated: estimate, lot: change.action === "receive" ? change.lot : undefined,
        preparation: change.action === "make" ? change.batch.lines.map(({ handle, qty }) => ({ handle, qty })) : undefined,
        date, actor, action: change.action, delta, reason, amount, balance,
      }
      const taller = { config: { price, pack, from, to, loss }, estimate, history: [record, ...history].slice(0, 100) }
      return [{
        location_id: level.location_id, inventory_item_id: level.inventory_item_id,
        stocked_quantity: balance, metadata: { ...level.metadata, taller },
      }]
    })
    // Single Inventory transaction for quantities and their movement history, including multi-bouquet runs.
    await container.resolve(Modules.INVENTORY).updateInventoryLevels(updates)
    return true
  })
}
