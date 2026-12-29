import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { getChileCivilDate } from "../../../store/neni/checkout/validation"
import {
  allowed,
  isolated,
  channelNames,
  connect,
  devices,
  handle,
  live,
} from "../../../../modules/inteligencia/events"
import { dayShift, range } from "../../../../modules/inteligencia/period"
import { report } from "../../../../modules/inteligencia/panel"

const filters = z
  .object({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    device: devices.optional(),
    product: handle.optional(),
    channel: z.string().max(100).optional(),
  })
  .strict()

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  const operators = allowed(process.env.NENI_ANALYTICS_OPERATORS)
  const auth = req.auth_context
  if (
    !isolated() ||
    auth?.actor_type !== "user" ||
    !auth.actor_id ||
    ((live() || operators.length > 0) && !operators.includes(auth.actor_id))
  )
    return res.sendStatus(403)
  const parsed = filters.safeParse(req.query)
  if (!parsed.success) return res.status(400).json({ message: "Revisa los filtros." })
  const today = getChileCivilDate()
  const { from = dayShift(today, -27), to = today, channel, product, device } = parsed.data
  const period = range(from, to)
  if (from < "2020-01-01" || from > to || to > today || period.days > 366)
    return res.status(400).json({ message: "Elige hasta 366 días, sin fechas futuras." })
  const db = connect(req.scope)
  const channels = await db("sales_channel")
    .select("id", "name")
    .whereIn("name", channelNames())
    .whereNull("deleted_at")
    .where("is_disabled", false)
    .orderBy("name")
  const chosen = channel ?? channels[0]?.id
  if (!chosen || !channels.some((c) => c.id === chosen))
    return res.status(403).json({ message: "Canal no disponible para este panel." })
  const products = await db("product as p")
    .join("product_sales_channel as c", "c.product_id", "p.id")
    .where("c.sales_channel_id", chosen)
    .whereNull("p.deleted_at")
    .whereNull("c.deleted_at")
    .select("p.handle", "p.title")
    .orderBy("p.title")
    .limit(500)
  if (product && !products.some((p) => p.handle === product))
    return res.status(400).json({ message: "Ramo ajeno al canal." })
  res.json({ ...(await report(req.scope, chosen, period, today, device, product)), channels, products })
}
