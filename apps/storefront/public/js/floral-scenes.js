import { createWind } from "./botanical-wind.js"

const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
const mobile = window.matchMedia("(pointer: coarse)")
const device = window.navigator
const limited = device.connection?.saveData || device.deviceMemory <= 2 || device.hardwareConcurrency <= 2

// Decorations never capture a tap. Test the visible bounds at most once per
// frame, including for touchmove while the browser is scrolling the page.
function mount() {
  const visible = new Set()
  const scenes = new Map()
  const settling = new Map()
  let blocked = true
  let previousX
  let frame = 0

  function stop(plant) {
    clearTimeout(settling.get(plant))
    settling.delete(plant)
    plant.classList.remove("is-breezy")
  }
  function sync() {
    blocked = motion.matches || document.hidden || Boolean(document.querySelector("dialog[open]"))
    if (blocked) visible.forEach(stop)
    for (const [field, wind] of scenes) {
      if (motion.matches) wind.dispose()
      else wind.setActive(!blocked && visible.has(field))
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target)
      else {
        visible.delete(target)
        stop(target)
      }
    }
    sync()
  })
  for (const host of document.querySelectorAll("[data-floral-scene]")) {
    const field = host.querySelector(".wind-field")
    const count = host.hasAttribute("data-foliage-only") ? 0 : mobile.matches ? 2 : 3
    scenes.set(field, createWind(field, host.querySelectorAll("[data-bend]"), count))
    observer.observe(field)
  }
  const plants = "[data-plant]"
  document.querySelectorAll(plants).forEach(el => observer.observe(el))
  // React can add or remove catalog margins as the customer filters products.
  const grid = document.querySelector(".catalog")
  if (grid) {
    const changed = new MutationObserver(records => {
      for (const record of records) {
        for (const node of [...record.removedNodes, ...record.addedNodes]) {
          if (node.nodeType !== 1) continue
          const items = node.matches(plants) ? [node] : node.querySelectorAll(plants)
          for (const item of items) {
            if (item.isConnected) observer.observe(item)
            else {
              stop(item)
              visible.delete(item)
              observer.unobserve(item)
            }
          }
        }
      }
    })
    changed.observe(grid, { childList: true, subtree: true })
  }

  function breeze(event) {
    if (blocked || frame || event.touches?.length > 1) return
    const { clientX: x, clientY: y } = event.touches?.[0] ?? event
    frame = requestAnimationFrame(() => {
      frame = 0
      if (blocked) return
      const direction = x < previousX ? -1 : 1
      previousX = x
      for (const plant of visible) {
        const wind = scenes.get(plant)
        if (wind) {
          wind.stir(x, y, direction)
          continue
        }
        if (plant.classList.contains("is-breezy")) continue
        const rect = plant.getBoundingClientRect()
        if (x < rect.left - 10 || x > rect.right + 10 || y < rect.top - 10 || y > rect.bottom + 10) continue
        plant.style.setProperty("--direction", plant.closest(".right") ? -direction : direction)
        plant.classList.add("is-breezy")
        // Both stems have returned to rest by 1.77s, including the delayed sprig.
        settling.set(plant, setTimeout(() => stop(plant), 1800))
      }
    })
  }
  for (const type of ["pointerdown", "pointermove", "touchmove"]) {
    document.addEventListener(type, breeze, { passive: true })
  }
  new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] })
  document.addEventListener("visibilitychange", sync)
  motion.addEventListener("change", sync)
  window.addEventListener("pageshow", sync)
  sync()
}

if (!limited && window.IntersectionObserver && window.MutationObserver &&
    window.Element?.prototype.animate &&
    window.Path2D && motion.addEventListener) mount()
