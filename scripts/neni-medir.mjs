// Lecturas locales de la primera visita al catálogo, sin carrito ni datos personales.
import { readdir, stat } from "node:fs/promises"
import { setTimeout as sleep } from "node:timers/promises"

const port = Number(process.env.NENI_MEDIR_PUERTO || 9000)
const key = process.env.PUBLIC_MEDUSA_PUBLISHABLE_KEY
if (!Number.isInteger(port) || port < 1 || port > 65535 || !key?.startsWith("pk_")) {
  throw new Error("Revisa NENI_MEDIR_PUERTO y la clave publicable del laboratorio")
}
const rounds = 20
const output = { date: new Date().toISOString(), node: process.version, assets: {}, rounds, series: [] }
for (const folder of ["dist", "dist-vitrina"]) {
  const dir = "apps/storefront/" + folder
  const paths = await readdir(dir, { recursive: true }).catch(err => {
    if (err.code === "ENOENT") return []
    throw err
  })
  const sizes = []
  for (const file of paths) {
    const info = await stat(dir + "/" + file)
    if (info.isFile()) sizes.push(info.size)
  }
  if (sizes.length) output.assets[folder] = {
    files: sizes.length, totalBytes: sizes.reduce((sum, x) => sum + x, 0), largestBytes: Math.max(...sizes),
  }
}

async function visit() {
  const start = performance.now()
  let bytes = 0
  async function get(path) {
    const response = await fetch("http://127.0.0.1:" + port + "/store/" + path, {
      headers: { "x-publishable-api-key": key }, redirect: "error", signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) throw new Error("HTTP " + response.status)
    const body = await response.text()
    bytes += Buffer.byteLength(body)
    return JSON.parse(body)
  }
  const [season, reviews, data] = await Promise.all([
    get("neni/temporada"), get("neni/reviews"),
    get("regions?limit=50").then(({ regions }) => {
      const region = regions.find(item => item.currency_code === "clp" && item.name === "Chile")
      if (!region) throw new Error("Falta la región Chile")
      return get("products?" + new URLSearchParams({
        limit: "100", region_id: region.id, country_code: "cl",
        fields: "*variants.calculated_price,+metadata,*images",
      }))
    }),
  ])
  if (!Array.isArray(season.unavailable) || !Array.isArray(reviews.ratings) ||
      !data.products.length || data.products.length !== data.count) {
    throw new Error("Catálogo incompleto")
  }
  return { ms: performance.now() - start, bytes, products: data.count }
}

const warmup = await visit()
output.products = warmup.products
output.apiBytesDecoded = warmup.bytes
for (const parallel of [1, 3, 6, 10]) {
  const times = []
  let failures = 0
  for (let i = 0; i < rounds; i++) {
    const results = await Promise.allSettled(Array.from({ length: parallel }, visit))
    for (const result of results) {
      if (result.status === "fulfilled" && result.value.products === output.products) times.push(result.value.ms)
      else failures++
    }
    await sleep(150)
  }
  times.sort((a, b) => a - b)
  const percentile = p => times.length ? Math.round(times[Math.ceil(times.length * p) - 1]) : null
  output.series.push({ parallel, success: times.length, failures, p50: percentile(.5), p95: percentile(.95), max: percentile(1) })
  if (failures) {
    process.exitCode = 1
    break
  }
}
console.log(JSON.stringify(output, null, 2))
