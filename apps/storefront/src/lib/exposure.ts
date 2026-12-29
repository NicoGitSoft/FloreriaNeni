import { mediaFields, send, track } from "./signals"

const fraction = Number(import.meta.env.PUBLIC_NENI_VISIBLE_RATIO) || 0.5
const threshold = Math.min(1, Math.max(0.1, fraction))
const minimum = Math.max(250, Number(import.meta.env.PUBLIC_NENI_VISIBLE_MS) || 1000)
const idle = 30000
const selector = ".product-card[data-product-handle], .neni-quick-dialog__frame img[aria-hidden=false]"
type Reading = { since: number; data: Parameters<typeof track>[0] }
export function observeExposure() {
  if (!("IntersectionObserver" in window)) return () => {}
  const running = new Map<HTMLElement, Reading>()
  // Si una pestaña vuelve al frente, continúa la foto sin simular otra selección.
  const shown = new WeakMap<HTMLElement, string>()
  const candidates = new Set<HTMLElement>()
  const observed = new Set<HTMLElement>()
  let idleTimer: number,
    frame = 0,
    scrollTimer: number,
    awake = true
  let lastY = scrollY
  let lastScroll = ""
  function finish(el: HTMLElement) {
    const current = running.get(el)
    if (!current) return
    const ms = Math.round(performance.now() - current.since)
    if (ms >= (current.data.kind === "photo" ? 100 : minimum)) {
      if (current.data.kind === "photo") shown.set(el, String(current.data.photo))
      track({ ...current.data, ms })
    }
    running.delete(el)
  }
  function finishAll() {
    running.forEach((_, el) => finish(el))
  }
  function position(el: HTMLElement) {
    const cards = Array.from(el.parentElement!.querySelectorAll<HTMLElement>(".product-card"))
    const tops = [...new Set(cards.map((c) => c.offsetTop))]
    return {
      row: tops.indexOf(el.offsetTop) + 1,
      col: cards.filter((c) => c.offsetTop === el.offsetTop).indexOf(el) + 1,
    }
  }
  function sample() {
    frame = 0
    if (!awake || document.hidden) {
      finishAll()
      return
    }
    const dialog = document.querySelector("dialog[open]")
    for (const el of candidates) {
      const photo = el instanceof HTMLImageElement
      const img = photo ? el : el.querySelector("img")
      if (!img?.complete || !img.naturalWidth || !el.isConnected || (dialog && !dialog.contains(el))) {
        finish(el)
        continue
      }
      const r = el.getBoundingClientRect()
      const area = Math.min(innerHeight, r.height) * Math.min(innerWidth, r.width)
      const h = Math.min(innerHeight, r.bottom) - Math.max(0, r.top)
      const w = Math.min(innerWidth, r.right) - Math.max(0, r.left)
      if (!area || h <= 0 || w <= 0 || (h * w) / area < threshold || !intersecting.has(el)) {
        finish(el)
        continue
      }
      if (running.has(el)) continue
      const data = photo
        ? {
            kind: "photo",
            product: img.dataset.bouquet,
            mode: img.dataset.mode,
            ...mediaFields(img.getAttribute("src")!, Number(img.dataset.index)),
          }
        : {
            kind: "expose",
            product: el.dataset.productHandle,
            ...position(el),
            sort: el.dataset.sort,
            filtered: el.dataset.filtered === "true",
          }
      if ("mode" in data && shown.has(el)) data.mode = "resume"
      running.set(el, { since: performance.now(), data })
    }
  }
  function requestSample() {
    if (!frame) frame = requestAnimationFrame(sample)
  }
  const intersecting = new Set<HTMLElement>()
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement
        if (!observed.has(el)) continue
        const a = entry.intersectionRect,
          b = entry.boundingClientRect
        const visible =
          a.height * a.width >= threshold * Math.min(b.height, innerHeight) * Math.min(b.width, innerWidth)
        if (entry.isIntersecting) candidates.add(el)
        else candidates.delete(el)
        if (entry.isIntersecting && visible) intersecting.add(el)
        else {
          intersecting.delete(el)
          finish(el)
        }
      }
      requestSample()
    },
    { threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
  )
  function refresh() {
    const next = new Set(document.querySelectorAll<HTMLElement>(selector))
    for (const el of observed)
      if (!next.has(el)) {
        finish(el)
        shown.delete(el)
        io.unobserve(el)
        observed.delete(el)
        intersecting.delete(el)
        candidates.delete(el)
      }
    for (const el of next)
      if (!observed.has(el)) {
        io.observe(el)
        observed.add(el)
      }
    requestSample()
  }
  const changes = new MutationObserver((records) => {
    if (
      !records.some(
        (r) =>
          r.type === "attributes" ||
          [...r.addedNodes, ...r.removedNodes].some(
            (n) => n instanceof Element && (n.matches(selector) || n.querySelector(selector)),
          ),
      )
    )
      return
    for (const r of records) if (r.type === "attributes" && r.target instanceof HTMLElement) finish(r.target)
    refresh()
  })
  changes.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["open", "aria-hidden", "data-sort", "data-filtered", "data-mode", "src"],
  })
  function activity() {
    if (!awake) {
      awake = true
      requestSample()
    }
    clearTimeout(idleTimer)
    idleTimer = window.setTimeout(() => {
      awake = false
      finishAll()
    }, idle)
  }
  function scroll() {
    activity()
    requestSample()
    clearTimeout(scrollTimer)
    scrollTimer = window.setTimeout(() => {
      if (document.hidden || document.querySelector("dialog[open]")) return
      const mid = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("section")
      const section =
        mid?.id === "flores"
          ? "catalog"
          : mid?.id === "neni"
            ? "workshop"
            : mid?.id === "contacto"
              ? "contact"
              : "other"
      const rect = mid?.getBoundingClientRect()
      const depth = rect
        ? Math.max(0, Math.min(10, Math.floor((10 * (innerHeight - rect.top)) / rect.height)))
        : 0
      const row = [...running.values()].find((i) => i.data.row)?.data.row ?? 0
      const back = lastY - scrollY > 80
      lastY = scrollY
      const summary = { kind: "scroll", section, depth, back, row }
      const value = JSON.stringify(summary)
      if (lastScroll !== value) {
        track(summary)
        lastScroll = value
      }
    }, 700)
  }
  function visibility() {
    if (document.hidden) {
      finishAll()
      void send(true)
    } else {
      activity()
      refresh()
    }
  }
  function leave() {
    finishAll()
    void send(true)
  }
  // Solo acciones de paso único. Galería y cantidades admiten toques sucesivos.
  let lastControl: Element | null = null,
    firstClick = 0,
    clicks = 0
  function clicked(e: Event) {
    const control = (e.target as Element)?.closest?.(
      ".product-card__media,.cart-summary__checkout,.checkout-submit",
    )
    if (control) {
      const now = performance.now()
      if (control !== lastControl || now - firstClick > 1400) {
        firstClick = now
        clicks = 0
      }
      lastControl = control
      if (++clicks === 3)
        track({
          kind: "repeat",
          action: control.matches(".product-card__media")
            ? "open"
            : control.matches(".checkout-submit")
              ? "save"
              : "checkout",
        })
    }
    const a = (e.target as Element)?.closest?.("a")
    if (a && /^(wa\.me|api\.whatsapp\.com)$/.test(a.hostname)) track({ kind: "whatsapp" })
  }
  const events: [string, EventListener][] = [
    ["load", requestSample],
    ["resize", requestSample],
    ["pointerdown", activity],
    ["keydown", activity],
    ["click", clicked],
    ["scroll", scroll],
    ["visibilitychange", visibility],
    ["pagehide", leave],
    ["pageshow", visibility],
    ["neni-close-intervals", finishAll],
  ]
  for (const [type, handler] of events)
    window.addEventListener(type, handler, { capture: true, passive: true })
  refresh()
  activity()
  return () => {
    io.disconnect()
    changes.disconnect()
    clearTimeout(idleTimer)
    clearTimeout(scrollTimer)
    cancelAnimationFrame(frame)
    for (const [type, handler] of events) window.removeEventListener(type, handler, true)
    finishAll()
  }
}
