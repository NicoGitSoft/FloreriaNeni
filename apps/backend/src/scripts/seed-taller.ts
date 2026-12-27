import type { ExecArgs } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createInventoryItemsWorkflow, createInventoryLevelsWorkflow } from "@medusajs/medusa/core-flows"
import { keys, sku, supplies } from "../modules/production/recetario"

export default async function seedTaller({ container }: ExecArgs) {
  if (process.env.NODE_ENV === "production" || !process.env.DATABASE_URL ||
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(process.env.DATABASE_URL).hostname)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "El inventario de ejemplo requiere una base local de desarrollo.")
  }
  const locations = await container.resolve(Modules.STOCK_LOCATION).listStockLocations({ name: "Taller Neni" })
  if (locations.length !== 1) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Prepara el catálogo con pnpm neni:bootstrap.")
  const location_id = locations[0].id
  const inventory = container.resolve(Modules.INVENTORY)
  const existing = await inventory.listInventoryItems({ sku: keys.map(sku) }, { take: keys.length })
  if (existing.some(x => x.metadata?.neni_taller !== "lab-1")) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Algún SKU de prueba ya pertenece a otro inventario.")
  const fresh = keys.filter(k => !existing.some(x => x.sku === sku(k)))
  if (fresh.length) {
    const { result } = await createInventoryItemsWorkflow(container).run({ input: {
      items: fresh.map(key => ({
        sku: sku(key), title: "Taller · " + supplies[key].name, unit_of_measure: supplies[key].unit,
        requires_shipping: false, metadata: { neni_taller: "lab-1" },
        description: "Inventario de laboratorio de Neni. Sin vínculo con variantes de venta.",
      })),
    } })
    existing.push(...result)
  }
  const levels = await inventory.listInventoryLevels({
    inventory_item_id: existing.map(item => item.id), location_id,
  }, { take: keys.length })
  const missing = keys.flatMap(key => {
    const item = existing.find(x => x.sku === sku(key))!
    if (levels.some(x => x.inventory_item_id === item.id)) return []
    const size = supplies[key].pack
    const stocked_quantity = Math.floor(size * (0.6 + Math.random() * 1.2))
    return [{ inventory_item_id: item.id, location_id, stocked_quantity }]
  })
  if (missing.length) await createInventoryLevelsWorkflow(container).run({ input: { inventory_levels: missing } })
  console.log("Insumos del taller · %d niveles nuevos, %d conservados", missing.length, levels.length)
}
