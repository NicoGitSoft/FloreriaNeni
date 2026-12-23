import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { REVIEWS } from "../../../../modules/reviews"
import type ReviewService from "../../../../modules/reviews/service"

const decision = z.object({
  id: z.string().min(1).max(100),
  status: z.enum(["published", "hidden"]),
}).strict()

const filters = z.object({
  status: z.enum(["pending", "published", "hidden"]).default("pending"),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
})

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  const input = filters.safeParse(req.query)
  if (!input.success) return res.status(400).json({ message: "Filtro inválido." })
  const service = req.scope.resolve<ReviewService>(REVIEWS)
  const [reviews, count] = await service.listAndCountNeniReviews({ status: input.data.status }, {
    select: ["id", "product_title", "rating", "comment", "status", "updated_at"],
    order: { updated_at: "DESC" }, skip: input.data.offset, take: 20,
  })
  res.json({ reviews, count })
}

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const parsed = decision.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: "Decisión inválida." })
  const service = req.scope.resolve<ReviewService>(REVIEWS)
  const review = await service.retrieveNeniReview(parsed.data.id)
  if (review.status === "invited" || !review.rating) {
    return res.status(409).json({ message: "Esta invitación no tiene respuesta." })
  }
  await service.updateNeniReviews(parsed.data)
  res.json({ status: parsed.data.status })
}
