// Analítica voluntaria de primera parte, aislada del estado del carrito.
export const configured = !import.meta.env.NENI_VITRINA && import.meta.env.PUBLIC_NENI_ANALYTICS === "true"
export const consentKey = "neni_medicion_v1"
const sessionKey = "neni_sesion_v1"
const ttl = 30 * 60_000
type Session = { id: string; seq: number; time: number; source: string }
type Detail = { kind: string } & Record<string, string | number | boolean | undefined>
type Packet = {
  id: string
  at: number
  session: string
  seq: number
  device: string
  source: string
  v: 1
  detail: Detail
}
let queue: Packet[] = []
let active = false
let pending: AbortController | undefined
let timer: number | undefined
let retries = 0
let inMemory: Session | undefined
let lastView = ""
const url = import.meta.env.NENI_VITRINA
  ? ""
  : String(import.meta.env.PUBLIC_MEDUSA_BACKEND_URL ?? "http://127.0.0.1:9000").replace(/\/$/, "")
const key = import.meta.env.NENI_VITRINA ? "" : import.meta.env.PUBLIC_MEDUSA_PUBLISHABLE_KEY
function origin() {
  const value = new URLSearchParams(location.search).get("utm_source")?.toLowerCase()
  return !value ? "direct" : ["facebook", "instagram", "whatsapp", "google"].includes(value) ? value : "other"
}
function session(now: number): Session {
  try {
    inMemory = JSON.parse(sessionStorage.getItem(sessionKey) ?? "null") ?? inMemory
  } catch {
    /* almacenamiento privado */
  }
  const s = inMemory
  if (!s || now - s.time > ttl || now < s.time || s.seq >= 100000) {
    void send(true)
    lastView = ""
    inMemory = { id: crypto.randomUUID(), seq: 0, time: now, source: origin() }
  }
  return inMemory!
}
export function optIn(value: boolean) {
  active = configured && value && !!key && typeof crypto.randomUUID === "function"
  if (!active) {
    pending?.abort()
    clearTimeout(timer)
    timer = undefined
    retries = 0
    queue = []
    inMemory = undefined
    lastView = ""
    try {
      sessionStorage.removeItem(sessionKey)
    } catch {
      /* sin almacenamiento */
    }
  }
}
function schedule() {
  if (!active || timer !== undefined || pending || !queue.length) return
  timer = window.setTimeout(() => void send(), retries ? 1000 * 2 ** retries : 3500)
}
export function track(detail: Detail) {
  if (!active) return
  try {
    const at = Date.now()
    const s = session(at)
    s.time = at
    s.seq++
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(s))
    } catch {
      /* solo en memoria */
    }
    queue.push({
      v: 1,
      id: crypto.randomUUID(),
      session: s.id,
      seq: s.seq,
      at,
      source: s.source,
      device: innerWidth < 720 ? "mobile" : innerWidth < 1024 ? "tablet" : "desktop",
      detail,
    })
    if (queue.length > 48) queue.shift()
    if (queue.length >= 12 && !pending) void send()
    else schedule()
  } catch {
    /* medir jamás debe impedir la compra */
  }
}
export function view(detail: Detail) {
  if (!active) return
  const id = detail.kind + ":" + String(detail.product ?? "")
  if (id === lastView) return
  lastView = id
  track(detail)
}
export function endView() {
  lastView = ""
}
export async function send(leaving = false) {
  if (!active || !queue.length || (!leaving && pending)) return
  window.clearTimeout(timer)
  timer = undefined
  const controller = new AbortController()
  if (!leaving) pending = controller
  queue = queue.filter((e) => Date.now() - e.at < 540000)
  const batch = queue.splice(0, queue.slice(0, 12).filter((e) => e.session === queue[0].session).length)
  if (!batch.length) {
    if (!leaving) pending = undefined
    return
  }
  const deadline = window.setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(url + "/store/neni/eventos", {
      method: "POST",
      body: JSON.stringify({ events: batch }),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
      keepalive: true,
      headers: { "Content-Type": "application/json", "x-publishable-api-key": key },
    })
    if (response.status === 429 || response.status >= 500) throw new Error()
    retries = 0
  } catch {
    if (active && !leaving && pending === controller && retries < 2) {
      retries++
      queue = [...batch, ...queue].slice(0, 48)
    } else retries = 0
  } finally {
    clearTimeout(deadline)
    if (pending === controller) pending = undefined
    schedule()
  }
}

// Identificador de recurso, independiente del orden. Nunca enviar su URL.
export function mediaFields(src: string, index: number) {
  const path = src.split(/[?#]/)[0]
  let a = 2166136261,
    b = 0x9e3779b9
  for (const c of path) {
    a = Math.imul(a ^ c.charCodeAt(0), 16777619)
    b = Math.imul(b ^ c.charCodeAt(0), 0x5bd1e995)
  }
  return {
    index: index + 1,
    photo: [a, b].map((x) => (x >>> 0).toString(16).padStart(8, "0")).join(""),
    edition: /\/estudio\/[^/]+_IA\.webp$/.test(path)
      ? "studio"
      : /^\/images\/products\/[^/]+\.jpeg$/.test(path)
        ? "original"
        : "unknown",
  }
}
