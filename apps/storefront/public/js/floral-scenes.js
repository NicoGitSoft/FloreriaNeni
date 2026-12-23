import { createWind } from "./botanical-wind.js"

const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
const coarse = window.matchMedia("(pointer: coarse)")
const control = document.querySelector("[data-wind-toggle]")
let paused = false

function scene(host) {
  const field = host.querySelector(".wind-field")
  if (!field || !field.animate) return () => {}
  const hero = host.hasAttribute("data-botanical-wind")
  const foliageOnly = host.hasAttribute("data-foliage-only")
  const layers = host.querySelectorAll("[data-bend]")
  let visible = false, wind

  function sync(blocked) {
    const active = visible && !blocked && !motion.matches
    if (motion.matches && wind) {
      wind.dispose()
      wind = undefined
    }
    if (active && !wind) {
      const count = coarse.matches ? (hero ? 5 : 3) : (hero ? 9 : 6)
      wind = createWind(field, layers, foliageOnly ? 0 : count)
    }
    wind?.setActive(active)
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    syncAll()
  })
  intersection.observe(field)
  const resize = new ResizeObserver(() => { if (visible) wind?.resize() })
  resize.observe(field)
  const stir = event => wind?.stir(event)
  host.addEventListener("pointerdown", stir, { passive: true })
  host.addEventListener("pointermove", stir, { passive: true })
  return sync
}

function syncAll() {
  const blocked = paused || document.hidden || Boolean(document.querySelector("dialog[open]"))
  scenes.forEach(sync => sync(blocked))
  if (control) control.hidden = motion.matches
}

const scenes = Array.from(document.querySelectorAll("[data-floral-scene]"), scene)
const observer = new MutationObserver(syncAll)
observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] })
control?.addEventListener("click", () => {
  paused = !paused
  control.setAttribute("aria-pressed", String(!paused))
  control.querySelector("span").textContent = paused ? "Activar brisa" : "Pausar brisa"
  syncAll()
})
document.addEventListener("visibilitychange", syncAll)
motion.addEventListener("change", syncAll)
window.addEventListener("pageshow", syncAll)
syncAll()
