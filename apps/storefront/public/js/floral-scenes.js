import { createWind } from "./botanical-wind.js"
import { preparePlant } from "./plant-canvas.js"

const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
const mobile = window.matchMedia("(pointer: coarse)")
const device = window.navigator
const limited = device.connection?.saveData || device.deviceMemory <= 2 || device.hardwareConcurrency <= 2

function mount() {
  const visible = new Set()
  const scenes = new Map()
  const plants = new Map()
  const moving = new Set()
  let blocked = true
  let frame = 0
  let pointer
  let previous

  function stop(el) {
    moving.delete(el)
    plants.get(el)?.drawing?.dispose()
    plants.delete(el)
  }

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(tick)
  }

  async function start(el) {
    // The entire meadow shares a hit area, including the four stems behind it.
    const state = { bed: el.closest(".meadow-bed") }
    plants.set(el, state)
    try {
      const drawing = await preparePlant(el)
      if (plants.get(el) !== state) return
      state.drawing = drawing
      drawing.mount()
      if (state.gust) drawing.stir(performance.now() / 1000, ...state.gust)
      if (state.gust || state.bed) {
        moving.add(el)
        requestFrame()
      }
    } catch {
      // The stand-alone SVG is already visible if drawing isn't supported.
      if (plants.get(el) === state) stop(el)
    }
  }

  function sync() {
    blocked = motion.matches || document.hidden || Boolean(document.querySelector("dialog[open]"))
    if (blocked) {
      pointer = previous = undefined
      plants.forEach((_, el) => stop(el))
    } else {
      for (const el of visible) {
        if (!scenes.has(el) && !plants.has(el)) start(el)
      }
    }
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
    scenes.set(field, createWind(field, mobile.matches ? 2 : 3))
    observer.observe(field)
  }
  const selector = "[data-plant]"
  document.querySelectorAll(selector).forEach(el => observer.observe(el))
  // React can add or remove catalog margins as the customer filters products.
  const grid = document.querySelector(".catalog")
  if (grid) {
    const changed = new MutationObserver(records => {
      for (const record of records) {
        for (const node of [...record.removedNodes, ...record.addedNodes]) {
          if (node.nodeType !== 1) continue
          const items = node.matches(selector) ? [node] : node.querySelectorAll(selector)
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

  function stir({ x, y, time }, now) {
    const dt = previous ? time - previous.time : Infinity
    const dx = dt < 220 ? x - previous.x : 0
    const direction = Math.abs(dx) > 1 ? Math.sign(dx) :
      dt < 220 ? previous.direction : x > window.innerWidth / 2 ? -1 : 1
    previous = { x, time, direction }
    const strength = .88 + Math.min(.4, Math.abs(dx) / Math.max(dt, 8) * .32)
    for (const wind of scenes.values()) wind.stir(x, y, direction)
    let bedRect
    for (const [el, state] of plants) {
      const r = state.bed ? bedRect ??= state.bed.getBoundingClientRect() : el.getBoundingClientRect()
      if (x < r.left - 12 || x > r.right + 12 || y < r.top - 12 || y > r.bottom + 12) continue
      if (state.drawing) {
        state.drawing.stir(now, direction, strength)
        moving.add(el)
      } else state.gust = [direction, strength]
    }
  }

  // One clock for the whole page. A stationary, visible plant costs no frames.
  function tick(ms) {
    frame = 0
    if (blocked) return
    const now = ms / 1000
    if (pointer) stir(pointer, now)
    pointer = undefined
    for (const el of moving) {
      if (!plants.get(el).drawing.render(now)) moving.delete(el)
    }
    if (moving.size) requestFrame()
  }
  function breeze(event) {
    if (blocked || event.touches?.length > 1 || event.isPrimary === false) return
    const { clientX: x, clientY: y } = event.touches?.[0] ?? event
    pointer = { x, y, time: event.timeStamp }
    requestFrame()
  }
  for (const type of ["pointerdown", "pointermove", "touchmove"]) {
    document.addEventListener(type, breeze, { passive: true })
  }
  window.addEventListener("resize", () => {
    for (const [el, state] of plants) {
      if (!state.drawing) continue
      state.drawing.resize()
      moving.add(el)
    }
    if (moving.size) requestFrame()
  })
  new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] })
  document.addEventListener("visibilitychange", sync)
  motion.addEventListener("change", sync)
  window.addEventListener("pageshow", sync)
  sync()
}

if (!limited && window.IntersectionObserver && window.MutationObserver &&
    window.Element?.prototype.animate && window.Path2D && motion.addEventListener) mount()
