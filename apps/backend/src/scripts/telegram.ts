import type { ExecArgs } from "@medusajs/framework/types"
import { identify, notify, telegram } from "../modules/inteligencia/telegram"

export default async function operate({ container }: ExecArgs) {
  const action = process.env.NENI_TELEGRAM_MODE ?? "preview"
  if (action === "identify") return void console.log(await identify())
  if (action === "test") {
    await notify("Prueba privada de Neni. Bot conectado, sin datos de clientes.")
    return void console.log("Prueba confirmada.")
  }
  if (action !== "preview" && action !== "daily" && action !== "retry") throw Error("Modo no válido.")
  console.log(await telegram(container, action))
}
