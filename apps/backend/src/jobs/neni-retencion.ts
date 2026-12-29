import type { MedusaContainer } from "@medusajs/framework/types"
import { connect, expire, isolated, settings } from "../modules/inteligencia/events"

export default async function retention(container: MedusaContainer) {
  if (!isolated()) return
  const policy = settings(container)
  await expire(connect(container), policy.retentionDays, policy.retentionMonths)
}
export const config = { name: "neni-retencion", schedule: "17 6 * * *" }
