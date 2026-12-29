import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import {
  isolated,
  allowed,
  batch,
  channelNames,
  connect,
  enabled,
  ingest,
  reject,
} from "../../../../modules/inteligencia/events"

export async function POST(req: MedusaStoreRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "no-store")
  const channels = req.publishable_key_context?.sales_channel_ids ?? []
  const channel = channels[0]
  if (
    !isolated() ||
    !enabled() ||
    channels.length !== 1 ||
    !allowed(process.env.STORE_CORS).includes(req.get("origin") || "")
  ) {
    return res.sendStatus(403)
  }
  const db = connect(req.scope)
  const valid = await db("sales_channel")
    .where({ id: channel, is_disabled: false })
    .whereIn("name", channelNames())
    .whereNull("deleted_at")
    .first("id")
  if (!valid) return res.sendStatus(403)
  const input = batch.safeParse(req.body)
  if (input.success) {
    const handles = [
      ...new Set(
        input.data.events.flatMap((e) =>
          "product" in e.detail && e.detail.product ? [e.detail.product] : [],
        ),
      ),
    ]
    // No guardar identificadores arbitrarios ni productos de un canal distinto.
    const known = handles.length
      ? await db("product as p")
          .join("product_sales_channel as c", "c.product_id", "p.id")
          .where({ "c.sales_channel_id": channel, "p.status": "published" })
          .whereNull("p.deleted_at")
          .whereNull("c.deleted_at")
          .whereIn("p.handle", handles)
          .distinct("p.handle")
      : []
    if (known.length === handles.length) {
      await ingest(db, channel, input.data)
      return res.status(204).end()
    }
  }
  await reject(db, channel)
  return res.status(400).json({ message: "Lote inválido." })
}
