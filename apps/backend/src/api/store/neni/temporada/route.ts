import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import { unavailable } from "../../../../modules/production/temporada"
import { getChileCivilDate } from "../checkout/validation"

export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  return res.json({ unavailable: await unavailable(req.scope, getChileCivilDate()) })
}
