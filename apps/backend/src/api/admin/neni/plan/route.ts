import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ZodError } from "@medusajs/framework/zod"
import { planDay } from "../../../../modules/production/plan"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "no-store")
  try {
    return res.json(planDay(req.body))
  } catch (error) {
    if (error instanceof ZodError) {
      const issue = error.issues[0]
      return res.status(400).json({ message: "Revisa el campo " + issue.path.join(".") })
    }
    return res.status(400).json({ message: error instanceof Error ? error.message : "Revisa la jornada." })
  }
}
