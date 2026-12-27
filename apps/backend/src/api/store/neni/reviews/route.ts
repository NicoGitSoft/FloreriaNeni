import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { responseSchema, verifyInvitation } from "../../../../modules/reviews/invitation"

export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  const db = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const channels = req.publishable_key_context?.sales_channel_ids ?? []
  const published = db("neni_review").whereIn("channel_id", channels)
    .where({ status: "published" }).whereNull("deleted_at")

  if (process.env.NODE_ENV === "production") {
    published.whereNot("order_id", "like", "demo-neni-%")
  }
  const productId = req.query.product_id
  if (typeof productId === "string" && productId.length <= 100) {
    const reviews = await published.where("product_id", productId)
      .select("rating", "comment").orderBy("created_at", "desc").limit(10)
    return res.json({ reviews })
  }

  const ratings = await published.select("product_id").groupBy("product_id")
    .select(db.raw("bool_or(order_id like ?) as demo", ["demo-neni-%"]))
    .avg("rating as average").count("* as count")
  return res.json({ ratings: ratings.map(row => ({
    product_id: row.product_id, average: Number(row.average), count: Number(row.count), demo: row.demo,
  })) })
}

export async function POST(req: MedusaStoreRequest, res: MedusaResponse) {
  const parsed = responseSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: "Revisa tu enlace y tu evaluación." })
  const { token, rating, comment } = parsed.data
  const id = verifyInvitation(token, process.env.NENI_REVIEW_SIGNING_KEY)
  const db = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  // Test and consume the invitation in one PostgreSQL statement, even on concurrent submissions.
  const count = id && await db("neni_review").where({ id, status: "invited" })
    .whereNull("deleted_at").where("expires_at", ">", db.fn.now())
    .whereIn("channel_id", req.publishable_key_context?.sales_channel_ids ?? [])
    .update({ rating, comment, status: "pending", updated_at: db.fn.now() })
  if (!count) return res.status(410).json({ message: "Este enlace no es válido, ya se usó o venció." })
  return res.status(201).json({ status: "pending" })
}
