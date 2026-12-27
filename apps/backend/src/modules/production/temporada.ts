import type { MedusaContainer } from "@medusajs/framework/types"
import { readStock } from "./inventario"
import { produce } from "./produccion"
import { recipes } from "./recetario"

// No private costs, recipes, simulated quantities or waste data cross the Store boundary.
export async function unavailable(container: MedusaContainer, date: string) {
  if (process.env.NODE_ENV === "production") return []
  const state = await readStock(container)
  if (!state) return []
  return Object.keys(recipes).filter(handle => produce(state.stock, {
    date, lines: [{ handle, qty: 1, options: {} }],
  }).blocked.length > 0)
}
