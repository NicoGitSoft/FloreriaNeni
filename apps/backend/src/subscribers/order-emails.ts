import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { REVIEWS } from "../modules/reviews"
import type ReviewService from "../modules/reviews/service"
import { signInvitation } from "../modules/reviews/invitation"

const day = 86_400_000

export default async function orderEmails({ event, container }: SubscriberArgs<{ id: string }>) {
  if (process.env.NENI_ORDER_EMAILS !== "true") return
  const survey = event.name === "order.completed"
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [order] } = await query.graph({
    entity: "order",
    fields: [
      "id", "display_id", "email", "currency_code", "status", "sales_channel_id", "metadata",
      "items.product_id", "items.title", "items.quantity", "items.total", "total",
      "shipping_total", "discount_total", "tax_total", "shipping_address.address_1",
      "shipping_address.address_2", "shipping_address.city", "shipping_address.province",
    ],
    filters: { id: event.data.id },
  })
  if (!order?.email || order.status === "canceled" || !order.items?.length) return

  const key = "neni-" + event.name + "-" + order.id
  const subject = survey
    ? "¿Cómo llegó tu ramo? · Neni #" + order.display_id
    : "Recibimos tu pedido #" + order.display_id + " · Florería Neni"
  const lines: string[] = []
  if (survey) {
    const origin = process.env.NENI_STOREFRONT_ORIGIN
    const secret = process.env.NENI_REVIEW_SIGNING_KEY
    if (order.status !== "completed" || !order.sales_channel_id) return
    if (!origin || !/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin) || origin.endsWith(".invalid") ||
        !secret || secret.length < 32) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Configura el origen de la tienda y la firma de invitaciones.")
    }

    const service = container.resolve<ReviewService>(REVIEWS)
    const existing = await service.listNeniReviews({ order_id: order.id }, { take: null })
    const products = new Map<string, string>()
    for (const item of order.items) {
      if (item?.product_id && Number(item.quantity) > 0) products.set(item.product_id, item.title)
    }
    for (const [product_id, product_title] of products) {
      const invitation = existing.find(row => row.product_id === product_id) ?? await service.createNeniReviews({
        order_id: order.id, channel_id: order.sales_channel_id, product_id, product_title,
        expires_at: new Date(Date.now() + 30 * day),
      })
      if (invitation.status !== "invited" || new Date(invitation.expires_at).getTime() <= Date.now()) continue
      const token = signInvitation(invitation.id, secret)
      lines.push(product_title + "\n" + origin + "/opinar/#" + token)
    }
    if (!lines.length) return
    lines.unshift("Gracias por elegir a Neni. Nos encantaría saber qué te pareció cada diseño.")
    lines.push("Cada enlace es personal, se puede usar una vez y vence en 30 días. Tu opinión puede publicarse sin tu nombre tras revisión del taller.")
  } else {
    const money = new Intl.NumberFormat("es-CL", { style: "currency", currency: order.currency_code })
    const price = (amount: unknown) => money.format(Number(amount))
    const address = order.shipping_address
    const info = order.metadata?.neni_checkout as { requested_date?: string; fulfillment_method?: string } | undefined
    lines.push("Gracias por elegirnos. Este es el detalle de tu pedido #" + order.display_id + ".")
    for (const item of order.items) {
      if (item) lines.push(Number(item.quantity) + " × " + item.title + " · " + price(item.total))
    }
    lines.push("Despacho · " + price(order.shipping_total))
    if (Number(order.discount_total)) lines.push("Descuentos aplicados · " + price(order.discount_total))
    if (Number(order.tax_total)) lines.push("Impuestos incluidos en el total · " + price(order.tax_total))
    lines.push("Total · " + price(order.total) + " " + order.currency_code.toUpperCase())
    if (info?.fulfillment_method === "pickup") lines.push("Retiro en Metro")
    else if (address?.address_1) lines.push("Entrega en " + [address.address_1, address.address_2, address.city, address.province].filter(Boolean).join(", "))
    if (info?.requested_date) lines.push("Fecha solicitada · " + info.requested_date)
    lines.push("Si tienes dudas sobre tu pedido, escríbenos a florerianeni@gmail.com.")
  }

  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: order.email, channel: "email", template: survey ? "neni-review" : "neni-order",
    idempotency_key: key, resource_id: order.id, resource_type: "order",
    data: { subject, text: lines.join("\n\n"), key },
  })
}

export const config: SubscriberConfig = { event: ["order.placed", "order.completed"] }
