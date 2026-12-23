import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { REVIEWS } from "../modules/reviews"
import type ReviewService from "../modules/reviews/service"

type Decision = { id: string; status: "published" | "hidden" }

const moderateNeniReview = createStep("moderate-neni-review", async (input: Decision, { container }) => {
  const service = container.resolve<ReviewService>(REVIEWS)
  const review = await service.retrieveNeniReview(input.id)
  if (review.status === "invited" || !review.rating) return new StepResponse(false)
  await service.updateNeniReviews(input)
  return new StepResponse(true)
})

export const moderateReview = createWorkflow("moderate-review", (input: Decision) =>
  new WorkflowResponse(moderateNeniReview(input))
)
