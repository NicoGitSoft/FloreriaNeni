import { createHmac, timingSafeEqual } from "node:crypto"
import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"

export const responseSchema = z.object({
  token: z.string().regex(/^[a-zA-Z0-9_-]{1,100}\.[a-f0-9]{64}$/),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(600),
}).strict()

// Stable across delivery retries. The database also enforces expiry and single use.
export function signInvitation(id: string, key: string) {
  if (key.length < 32) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Falta configurar la firma de invitaciones.")
  return id + "." + createHmac("sha256", key).update("neni-review:" + id).digest("hex")
}

export function verifyInvitation(token: string, key?: string) {
  if (!key || key.length < 32) return null
  const [id] = token.split(".")
  const expected = Buffer.from(signInvitation(id, key))
  const candidate = Buffer.from(token)
  return candidate.length === expected.length && timingSafeEqual(candidate, expected) ? id : null
}
