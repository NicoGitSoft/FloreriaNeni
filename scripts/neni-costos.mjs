import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

// The same model is embedded in the standalone worksheet, with no CDN or tracking.
export const inputs = {
  dolar: [1025, "CLP por dólar", 1],
  recargo: [19, "Provisión sobre USD (%)", 0, 100],
  local: [29900, "EcoHosting final (CLP/mes)", 0],
  extras: [0, "Extras mensuales comunes (CLP)", 0],
  dominio: [9990, "Renovación .cl (CLP/año)", 0],
  semana: [4.5, "Pedidos por semana", 0],
  evento: [150, "Pedidos del evento completo", 0],
  web: [50, "Pedidos que pasarían por la web (%)", 0, 100],
  conversion: [3, "Sesiones que acaban en pedido (%)", .01, 100],
  frecuencia: [1.25, "Sesiones por visitante en el período", 1],
  punta: [2, "Sesiones del evento en 15 min (%)", 0, 100],
  minutos: [3, "Duración media de sesión (min)", .1, 15],
  sesiones: [2500, "Aperturas del mes a simular", 0],
  estaticos: [2.65, "MB estáticos por apertura", 0],
  fotos: [0, "MB de fotos desde VM por apertura", 0],
  mensajes: [450, "Avisos de texto al mes", 0],
  copia: [0.5, "GB por copia cifrada", 0],
  descargas: [30, "Copias enviadas fuera al mes", 0],
  imagen: [20, "GB por imagen exportada", 0],
  imagenes: [1, "Imágenes descargadas al mes", 0],
  bajada: [100, "Bajada de casa (Mbps)", 0.01],
  subida: [20, "Subida de casa (Mbps)", 0.01],
  otras: [0, "Otras salidas de la VM (GB/mes)", 0],
}

export function estimate(values, fields = inputs) {
  const v = {}
  for (const [key, [initial, label, min, max]] of Object.entries(fields)) {
    const value = values[key] ?? initial
    if (!Number.isFinite(value) || value < min || value > (max ?? 1e9)) throw Error("Revisa " + label)
    v[key] = value
  }
  const rate = v.dolar * (1 + v.recargo / 100)
  const weekly = v.semana * v.web / v.conversion
  const campaign = v.evento * v.web / v.conversion
  const arrivals = campaign * v.punta / 100
  const plans = [
    ["Pages · WhatsApp", 0], ["Pages + Oracle A1 · con cupo", 0],
    ["Vultr · USD 20 sin copia del proveedor", 20 * rate],
    ["Vultr · USD 24 con copia", 24 * rate],
    ["EcoHosting · XS", v.local],
    ["Lightsail · USD 24 sin copia", 24 * rate],
    ["VPSChile · 4.1 con IVA", 69990 * 1.19],
  ].map(([name, raw]) => {
    const hosting = Math.round(raw)
    const year = 12 * (hosting + v.extras) + v.dominio
    return { name, hosting, year, two: year * 2, three: year * 3 }
  })
  // GB decimales. El tráfico a Pages, al origen y a Object Storage se separa.
  const pagesGB = v.sesiones * v.estaticos / 1000
  const apiGB = v.sesiones * 50850 / 1e9
  const photosGB = v.sesiones * v.fotos / 1000
  const telegramGB = v.mensajes * 10000 / 1e9
  const backupsGB = v.copia * v.descargas
  const originGB = apiGB + photosGB + telegramGB + backupsGB + v.otras
  const imagesGB = v.imagen * v.imagenes
  const minutes = (gb, mbps) => gb * 8000 / (mbps * 0.8 * 60)
  return {
    weekly, weeklyVisitors: weekly / v.frecuencia, campaign, eventVisitors: campaign / v.frecuencia,
    arrivals, active: arrivals * v.minutos / 15, readsPerSecond: arrivals * 4 / 900,
    pagesGB, apiGB, photosGB, telegramGB, backupsGB, originGB, imagesGB,
    combinedGB: originGB + imagesGB, pullMinutes: minutes(v.copia, v.bajada),
    downloadMinutes: minutes(v.imagen, v.bajada), uploadMinutes: minutes(v.imagen, v.subida), plans,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  if (args[0] === "--html") {
    const page = readFileSync(new URL("./plantilla-costos.html", import.meta.url), "utf8")
    const faq = readFileSync(new URL("../docs/PREGUNTAS_INFRA.md", import.meta.url), "utf8")
    const questions = faq.split(/^## /m).slice(1).flatMap(section => {
      const [topic, ...items] = section.split(/^### /m)
      return items.map(item => {
        const [question, ...answer] = item.trim().split("\n")
        return [topic.trim(), question, answer.join(" ").trim()]
      })
    })
    const config = JSON.stringify({ inputs, questions }).replaceAll("<", "\\u003c")
    console.log(page.replace("/* modelo */", () => "const {inputs, questions} = " + config + ";\n" + estimate.toString()))
  } else {
    const values = {}
    for (const arg of args) {
      const [key, raw, extra] = arg.split("=")
      if (!Object.hasOwn(inputs, key) || !raw?.trim() || extra !== undefined) {
        throw Error("Usa nombre=valor. Parámetros: " + Object.keys(inputs).join(", "))
      }
      values[key] = Number(raw)
    }
    const { plans, ...traffic } = estimate(values)
    console.table(plans)
    console.table(traffic)
  }
}
