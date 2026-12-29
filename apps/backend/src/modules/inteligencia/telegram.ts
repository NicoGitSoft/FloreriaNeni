import { readFileSync } from "node:fs"
import type { MedusaContainer } from "@medusajs/framework/types"
import { channelNames, connect, isolated, type DB } from "./events"
import { report } from "./panel"
import { dayShift, range } from "./period"
import { getChileCivilDate } from "../../api/store/neni/checkout/validation"

type Daily = Awaited<ReturnType<typeof report>>
const clp = (n: number | null) =>
  n === null
    ? "sin datos"
    : n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 })
export function digest(d: Daily) {
  const { traffic: t, commerce: c, from } = d.current
  if (c.overflow || t.overflow) throw Error("Período demasiado grande para Telegram")
  const rows = [
    "Neni · " + from + " · Santiago" + (d.lab ? " · LABORATORIO" : ""),
    "Pedidos registrados " + c.count + " · neto " + clp(c.net) + " · ticket " + clp(c.ticket),
    "Contribución estimada " + clp(c.contribution),
    "Preferencias en carritos creados ese día " +
      d.baskets.preferences +
      " · inactivos 24 h " +
      d.baskets.stale,
    "Pago web bloqueado. Los pedidos registrados pueden estar impagos.",
  ]
  if (d.enabled && t.sessions) {
    const [open, added, cart, checkout, saved] = t.funnel
    rows.push(
      "Sesiones voluntarias " + t.sessions + (t.sessions < 30 ? " · muestra pequeña" : ""),
      "En orden · ficha " +
        open.ordered +
        " → agregado " +
        added.ordered +
        " → carrito " +
        cart.ordered +
        " → entrega " +
        checkout.ordered +
        " → guardada " +
        saved.ordered,
      "Búsquedas sin resultado " + t.noResults + " · clics a WhatsApp " + t.whatsapp,
    )
    const first = t.catalog[0]
    if (first?.exposed)
      rows.push(
        "Mayor exposición · " +
          first.product +
          " · abren " +
          first.opensAfter +
          "/" +
          first.exposed +
          " · agregan tras abrir " +
          first.add +
          "/" +
          first.opens,
      )
    const failures = t.actions
      .filter((a) => /\/(network|refused|unavailable|validation|server)$/.test(a.label))
      .reduce((n, a) => n + a.n, 0)
    if (failures) rows.push("Revisar " + failures + " errores de carrito o entrega en Medusa.")
  } else rows.push(d.enabled ? "Sin sesiones observadas." : "Medición de navegación desactivada.")
  if (t.quality.rejected) rows.push("Lotes rechazados " + t.quality.rejected)
  if (d.shop)
    rows.push(
      "Compras " +
        clp(d.shop.spent) +
        " · merma " +
        clp(d.shop.waste) +
        " · recetas sin disponibilidad hoy " +
        d.shop.recipes.filter((r) => !r.available).length,
    )
  return rows.join("\n")
}

function token() {
  const path = process.env.NENI_TELEGRAM_TOKEN_FILE
  const value = (path ? readFileSync(path, "utf8") : (process.env.NENI_TELEGRAM_TOKEN ?? "")).trim()
  if (!/^[1-9]\d{4,14}:[\w-]{30,100}$/.test(value) || value.includes("FICTICIO"))
    throw Error("Configura el token privado de BotFather.")
  return value
}

// No propagar respuestas, URL ni errores de red del proveedor a los logs de Medusa.
async function api(method: "sendMessage" | "getUpdates" | "getMe", body: Record<string, unknown>) {
  const key = token()
  try {
    const response = await fetch("https://api.telegram.org/bot" + key + "/" + method, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    if (!response.ok) throw Error()
    const result = await response.json()
    if (!result.ok) throw Error()
    return result.result
  } catch {
    throw Error("Telegram no confirmó la solicitud. Revisa el chat y la configuración privada.")
  }
}

export async function identify() {
  const bot = await api("getMe", {})
  const nonce = process.env.NENI_TELEGRAM_PAIR ?? ""
  if (!/^[a-f0-9]{16,48}$/.test(nonce)) throw Error("Falta el código temporal de vinculación.")
  const updates = await api("getUpdates", { timeout: 0, limit: 100, allowed_updates: ["message"] })
  const chats = new Set<string>()
  for (const { message: m } of updates) {
    if (
      m?.chat?.type === "private" &&
      m.chat.id === m.from?.id &&
      m.text === "/start " + nonce &&
      Math.abs(Date.now() / 1000 - m.date) < 600
    )
      chats.add(String(m.chat.id))
  }
  if (chats.size !== 1)
    throw Error("Se requiere un /start reciente con el código correcto en un único chat privado.")
  return "Bot @" + bot.username + " · NENI_TELEGRAM_CHAT_ID=" + [...chats][0]
}
export async function notify(text: string) {
  const chat = process.env.NENI_TELEGRAM_CHAT_ID ?? ""
  if (!/^[1-9]\d{0,15}$/.test(chat)) throw Error("Configura el chat privado.")
  const delivered = await api("sendMessage", {
    chat_id: chat,
    text,
    protect_content: true,
    link_preview_options: { is_disabled: true },
  })
  if (String(delivered?.chat?.id) !== chat) throw Error("El chat no coincide.")
}

export function afterNine(now: Date) {
  return (
    Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "America/Santiago",
        hourCycle: "h23",
        hour: "2-digit",
      }).format(now),
    ) >= 9
  )
}
export async function once(db: DB, channel: string, day: string, retry: boolean, send: () => Promise<void>) {
  // Reserva antes del envío. Ante una respuesta perdida se revisa el chat antes de reintentar manualmente.
  const key = { channel, day }
  const acquired = retry
    ? await db("neni_digest")
        .where(key)
        .whereNot("state", "sent")
        .whereRaw("updated < now() - interval '15 minutes'")
        .update({ state: "pending", updated: db.fn.now() })
        .returning("day")
    : await db("neni_digest")
        .insert({ ...key, state: "pending" })
        .onConflict(["channel", "day"])
        .ignore()
        .returning("day")
  if (!acquired.length) return false
  try {
    await send()
  } catch {
    await db("neni_digest").where(key).update({ state: "failed", updated: db.fn.now() })
    throw Error("Resumen sin confirmación. Revisa el chat antes de reintentar.")
  }
  await db("neni_digest").where(key).update({ state: "sent", updated: db.fn.now() })
  return true
}

export async function telegram(
  container: MedusaContainer,
  mode: "preview" | "daily" | "retry",
  now = new Date(),
) {
  if (!isolated()) throw Error("Ambiente y base incompatibles.")
  const db = connect(container)
  const day = dayShift(getChileCivilDate(now), -1)
  const name = process.env.NENI_TELEGRAM_CHANNEL || "Neni Web"
  const channels = await db("sales_channel")
    .where({ name, is_disabled: false })
    .whereNull("deleted_at")
    .limit(2)
  if (!channelNames().includes(name) || channels.length !== 1) throw Error("Canal inválido para resumen.")
  const channel = channels[0].id
  const message = async () =>
    digest(await report(container, channel, range(day, day), getChileCivilDate(now)))
  if (mode === "preview") return message()
  if (process.env.NENI_TELEGRAM_ENABLED !== "true") throw Error("Los envíos diarios están desactivados.")
  const sent = await once(db, channel, day, mode === "retry", async () => notify(await message()))
  return sent ? "Resumen confirmado." : "Sin envío nuevo para esa fecha."
}
