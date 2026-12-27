import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Solo el caso de prueba. No aceptar filtros de clientes ni devolver carritos abandonados.
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  if (process.env.NODE_ENV === "production" || process.env.NENI_ORDER_EMAILS === "true") {
    return res.sendStatus(404)
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [cart] } = await query.graph({
    entity: "cart",
    filters: { email: "ana@example.test" },
    fields: [
      "email", "metadata", "total", "discount_total", "updated_at", "items.title", "items.quantity",
      "promotions.code", "shipping_address.address_1", "shipping_address.address_2", "shipping_address.city",
      "shipping_address.province", "shipping_address.postal_code",
    ],
    pagination: { take: 1, order: { updated_at: "DESC" } },
  })
  const info = cart?.metadata?.neni_checkout as Record<string, string> | undefined
  if (!info) return res.json({ rows: [] })

  const address = cart.shipping_address
  const delivery = info.fulfillment_method === "delivery"
  const money = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" })
  const rows = [
    ["Ramos", cart.items?.map(item => item && `${item.quantity} × ${item.title}`).join(", ")],
    ["Comprador", [info.first_name, info.last_name].join(" ")],
    ["Contacto", [cart.email, info.phone].join(" · ")],
    ["Modalidad", delivery ? "Despacho" : "Retiro"],
    ["Fecha solicitada", String(info.requested_date).split("-").reverse().join("/")],
    ...(delivery ? [
      ["Recibe", [info.recipient_name || info.first_name, info.recipient_phone || info.phone].join(" · ")],
      ["Dirección", [address?.address_1, address?.address_2, address?.city, address?.province, address?.postal_code].filter(Boolean).join(", ")],
    ] : []),
    ["Tarjeta", info.gift_message || "Sin dedicatoria"],
    ["Cupón", cart.promotions?.map(p => p?.code).join(", ") || "Sin cupón"],
    ["Descuento", money.format(Number(cart.discount_total))],
    ["Total de ramos", money.format(Number(cart.total))],
  ]
  return res.json({ rows })
}
