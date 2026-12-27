import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"

const phoneSchema = z.string().trim().max(24).refine(
  (value) => /^\+?[0-9 ()-]+$/.test(value) && /^\d{8,15}$/.test(value.replace(/\D/g, "")),
  "Ingresa un teléfono válido."
)

const deliveryAddressSchema = z
  .object({
    recipient_name: z.string().trim().max(150).optional(),
    recipient_phone: phoneSchema.optional(),
    address_1: z.string().trim().min(1, "Ingresa la dirección.").max(255),
    address_2: z.string().trim().max(255).optional(),
    city: z.string().trim().min(1, "Ingresa la comuna.").max(100),
    province: z.string().trim().max(100).optional(),
    postal_code: z.string().trim().max(30).optional(),
  })
  .strict()

export const checkoutRequestSchema = z
  .object({
    cart_id: z.string().trim().regex(/^cart_[a-zA-Z0-9_-]{1,100}$/, "Carrito inválido."),
    first_name: z.string().trim().min(1, "Ingresa tu nombre.").max(100),
    last_name: z.string().trim().min(1, "Ingresa tu apellido.").max(100),
    email: z.string().trim().email("Ingresa un email válido.").max(254),
    phone: phoneSchema,
    fulfillment_method: z.enum(["pickup", "delivery"]),
    gift_message: z.string().trim().max(400, "La dedicatoria admite hasta 400 caracteres.").optional(),
    requested_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha válida."),
    delivery_address: deliveryAddressSchema.optional(),
  })
  .strict()

export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>

export function getChileCivilDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? ""

  return `${part("year")}-${part("month")}-${part("day")}`
}

function isValidCivilDate(value: string): boolean {
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
}

function normalizeOptionalField(value?: string): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export function validateCheckoutInput(
  input: unknown,
  options: {
    hasItems: boolean
    isCompleted?: boolean
    today?: string
    cartSalesChannelId?: string | null
    allowedSalesChannelIds?: string[]
  }
): CheckoutRequest {
  const parsed = checkoutRequestSchema.safeParse(input)

  if (!parsed.success) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      parsed.error.issues[0]?.message ?? "Revisa los datos del checkout."
    )
  }

  if (options.isCompleted) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Este carrito ya fue completado y no admite modificaciones."
    )
  }

  if (!options.hasItems) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Agrega un producto al carrito antes de continuar."
    )
  }

  if (
    options.allowedSalesChannelIds &&
    (
      !options.cartSalesChannelId ||
      !options.allowedSalesChannelIds.includes(options.cartSalesChannelId)
    )
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "El carrito no pertenece al canal de venta autorizado."
    )
  }

  const checkout = parsed.data

  if (!isValidCivilDate(checkout.requested_date)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Elige una fecha válida."
    )
  }

  if (checkout.requested_date < (options.today ?? getChileCivilDate())) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "La fecha solicitada no puede estar en el pasado."
    )
  }

  if (checkout.fulfillment_method === "delivery" && !checkout.delivery_address) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Completa la dirección para solicitar despacho."
    )
  }

  const { delivery_address, ...baseCheckout } = checkout

  if (checkout.fulfillment_method !== "delivery" || !delivery_address) {
    return {
      ...baseCheckout,
      email: checkout.email.toLowerCase(),
    }
  }

  const normalizedAddress: NonNullable<CheckoutRequest["delivery_address"]> = {
    ...(delivery_address.recipient_name && { recipient_name: delivery_address.recipient_name }),
    ...(delivery_address.recipient_phone && { recipient_phone: delivery_address.recipient_phone }),
    address_1: delivery_address.address_1,
    city: delivery_address.city,
    ...(normalizeOptionalField(delivery_address.address_2)
      ? { address_2: normalizeOptionalField(delivery_address.address_2) }
      : {}),
    ...(normalizeOptionalField(delivery_address.province)
      ? { province: normalizeOptionalField(delivery_address.province) }
      : {}),
    ...(normalizeOptionalField(delivery_address.postal_code)
      ? { postal_code: normalizeOptionalField(delivery_address.postal_code) }
      : {}),
  }

  return {
    ...baseCheckout,
    email: checkout.email.toLowerCase(),
    delivery_address: normalizedAddress,
  }
}
