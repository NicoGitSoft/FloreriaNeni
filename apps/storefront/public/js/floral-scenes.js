import { createWind } from "./botanical-wind.js"

const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
const coarse = window.matchMedia("(pointer: coarse)")
const control = document.querySelector("[data-wind-toggle]")
const scenes = new Map()
let paused = false

function mount(host) {
  const canvas = host.querySelector("canvas")
  if (!canvas) return
  const dialog = host instanceof HTMLDialogElement
  const hero = host.hasAttribute("data-botanical-wind")
  const count = dialog ? (coarse.matches ? 3 : 5) : (coarse.matches ? 8 : hero ? 15 : 16)
  const wind = createWind(canvas, host.querySelectorAll("[data-bend]"), count, coarse.matches)
  if (!wind) return

  let visible = false, raf = 0, previous = 0
  function frame(now) {
    wind.draw(previous ? (now - previous) / 1000 : 0)
    previous = now
    raf = requestAnimationFrame(frame)
  }
  function sync(modalOpen) {
    const active = !paused && visible && !document.hidden && !motion.matches &&
      (dialog ? host.open : !modalOpen)
    if (active && !raf) {
      previous = 0
      raf = requestAnimationFrame(frame)
    } else if (!active) {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      if (motion.matches) wind.clear()
    }
  }
  const onPointer = event => { if (raf) wind.stir(event) }
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    syncAll()
  })
  const resize = new ResizeObserver(wind.resize)
  wind.resize()
  intersection.observe(canvas)
  resize.observe(canvas)
  host.addEventListener("pointermove", onPointer, { passive: true })
  host.addEventListener("pointerdown", onPointer, { passive: true })
  scenes.set(host, {
    sync,
    dispose() {
      if (raf) cancelAnimationFrame(raf)
      intersection.disconnect()
      resize.disconnect()
      host.removeEventListener("pointermove", onPointer)
      host.removeEventListener("pointerdown", onPointer)
    }
  })
}

function syncAll() {
  const modalOpen = Boolean(document.querySelector("dialog[open]"))
  for (const [host, scene] of scenes) {
    if (!host.isConnected) {
      scene.dispose()
      scenes.delete(host)
    } else scene.sync(modalOpen)
  }
  if (control) control.hidden = motion.matches
}

// React mounts the quick view after the catalogue loads.
function discover() {
  for (const host of document.querySelectorAll("[data-floral-scene]")) {
    if (!scenes.has(host)) mount(host)
  }
  syncAll()
}
const observer = new MutationObserver(records => {
  if (records.some(record => record.type === "childList")) discover()
  else syncAll()
})
observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] })
control?.addEventListener("click", () => {
  paused = !paused
  control.setAttribute("aria-pressed", String(!paused))
  control.querySelector("span").textContent = paused ? "Activar brisa" : "Pausar brisa"
  syncAll()
})
document.addEventListener("visibilitychange", syncAll)
motion.addEventListener("change", syncAll)
window.addEventListener("pageshow", discover)
discover()
