import { model } from "@medusajs/framework/utils"

const NeniReview = model.define("neni_review", {
  id: model.id().primaryKey(),
  order_id: model.text(),
  channel_id: model.text(),
  product_id: model.text(),
  product_title: model.text(),
  expires_at: model.dateTime(),
  rating: model.number().nullable(),
  comment: model.text().nullable(),
  status: model.enum(["invited", "pending", "published", "hidden"]).default("invited"),
}).indexes([
  { on: ["order_id", "product_id"], unique: true },
  { on: ["channel_id", "status", "product_id"] },
])

export default NeniReview
