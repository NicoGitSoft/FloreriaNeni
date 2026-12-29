import type { MedusaContainer } from "@medusajs/framework/types"
import { afterNine, telegram } from "../modules/inteligencia/telegram"

export default async function daily(container: MedusaContainer) {
  if (process.env.NENI_TELEGRAM_ENABLED !== "true") return
  if (afterNine(new Date())) await telegram(container, "daily")
}
export const config = { name: "neni-telegram", schedule: "*/15 * * * *" }
