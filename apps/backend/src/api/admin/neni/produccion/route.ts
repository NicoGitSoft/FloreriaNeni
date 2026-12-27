import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { getChileCivilDate } from "../../../store/neni/checkout/validation"
import { changeStock, mutation, readStock } from "../../../../modules/production/inventario"
import { produce, requestSchema, summary, inSeason, yieldPerPack } from "../../../../modules/production/produccion"

const refresh = "El inventario cambió. Actualiza los datos y vuelve a revisar el lote."
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  const today = getChileCivilDate()
  const parsed = z.iso.date().safeParse(req.query.date ?? today)
  if (!parsed.success) return res.status(400).json({ message: "Elige una fecha válida." })
  const date = parsed.data
  const snapshot = await readStock(req.scope)
  if (!snapshot) return res.status(409).json({ message: "Prepara el inventario de laboratorio con pnpm neni:insumos." })
  const { revision, stock, history } = snapshot
  const materials = Object.values(stock).map(m => ({
    ...m, active: inSeason(m, Number(date.slice(5, 7))), yield: yieldPerPack(m),
  }))
  return res.json({ revision, date, today, materials, history, recipes: summary(stock, date) })
}

const simulation = z.object({ revision: z.string().length(64), batch: requestSchema }).strict()

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  const preview = simulation.safeParse(req.body)
  if (preview.success) {
    const snapshot = await readStock(req.scope)
    if (!snapshot || preview.data.revision !== snapshot.revision) return res.status(409).json({ message: refresh })
    return res.json(produce(snapshot.stock, preview.data.batch))
  }

  const input = mutation.safeParse(req.body)
  if (!input.success) return res.status(400).json({
    message: "Verifica cantidades, receta y rendimiento del envase. Máximo 30 ramos por lote.",
  })
  if (input.data.change.action === "make" && input.data.change.batch.date !== getChileCivilDate()) {
    return res.status(400).json({ message: "Registra únicamente preparaciones de hoy. Las demás fechas son proyecciones." })
  }
  const saved = await changeStock(req.scope, req.auth_context.actor_id, input.data)
  if (!saved) return res.status(409).json({ message: refresh })
  return res.json({ saved })
}
