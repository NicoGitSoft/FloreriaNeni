import type { NotificationTypes } from "@medusajs/framework/types"
import { AbstractNotificationProviderService, ModuleProvider, Modules } from "@medusajs/framework/utils"

export class WorkshopEmail extends AbstractNotificationProviderService {
  static identifier = "workshop-email"

  async send(notification: NotificationTypes.ProviderSendNotificationDTO) {
    const apiKey = process.env.NENI_RESEND_API_KEY
    const from = process.env.NENI_EMAIL_FROM
    const { subject, text, key } = notification.data ?? {}
    if (!apiKey || !from || typeof subject !== "string" || typeof text !== "string" || typeof key !== "string") {
      throw new Error("Revisa la configuración de correo del taller.")
    }
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ from, to: [notification.to], subject, text }),
    })
    if (!result.ok) throw new Error("El proveedor rechazó la notificación del pedido.")
    const { id } = await result.json()
    return { id }
  }
}

export default ModuleProvider(Modules.NOTIFICATION, { services: [WorkshopEmail] })
