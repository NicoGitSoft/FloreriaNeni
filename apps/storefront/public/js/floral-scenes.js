import { createWind } from "./botanical-wind.js"
import { loadPrint, preparePlant } from "./plant-svg.js"

const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
const mobile = window.matchMedia("(pointer: coarse)")
const device = window.navigator
const limited = device.connection?.saveData || device.deviceMemory <= 2 || device.hardwareConcurrency <= 2

function mount() {
  const visible = new Set()
  const fields = new Map()
  const header = document.querySelector(".site-header")
  let lastY = window.scrollY
  let lastDrift = lastY
  let scrollDirection = 1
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

  async function start(el, entry) {
    // The entire meadow shares a hit area, including the four stems behind it.
    const state = { bed: el.closest(".meadow-bed"), gust: entry }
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

  function sync(entering) {
    blocked = motion.matches || document.hidden || Boolean(document.querySelector("dialog[open]"))
    if (blocked) {
      pointer = previous = undefined
      plants.forEach((_, el) => stop(el))
    } else {
      for (const el of visible) {
        if (!fields.has(el) && !plants.has(el)) start(el, entering?.has(el) ? [scrollDirection, .96] : undefined)
      }
    }
    for (const [field, wind] of fields) {
      if (motion.matches || !visible.has(field)) wind.dispose()
      else wind.setActive(!blocked, scrollDirection)
    }
  }

  // Give the next row time to parse its SVG, especially on quick reversals.
  const approaching = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || motion.matches || document.hidden) continue
      approaching.unobserve(target)
      loadPrint(target).catch(() => {}) // The visible drawing can retry.
    }
  }, { rootMargin: "500px 0px" })
  function observePlant(el) {
    approaching.observe(el)
    observer.observe(el)
  }

  // Observe the exposed page below the sticky header in either direction.
  // Re-arm only after the plant has actually left, never on every scroll event.
  const observer = new IntersectionObserver(entries => {
    const entering = new Set()
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      if (isIntersecting && intersectionRatio !== 0) {
        // Let the first petals clear the edge before starting the wave.
        if (!fields.has(target) && intersectionRatio < .12) continue
        if (!visible.has(target)) entering.add(target)
        visible.add(target)
      } else {
        visible.delete(target)
        stop(target)
      }
    }
    sync(entering)
  }, { threshold: [0, .12], rootMargin: `-${header?.offsetHeight ?? 0}px 0px 0px` })

  // Each section owns its backdrop. On long catalogs only the visible bands
  // allocate petals. Resizing/filtering changes the count, not the scroll offset.
  const bands = new Map()
  function layout(scene) {
    const list = bands.get(scene)
    const count = Math.max(1, Math.round(scene.clientHeight / 820))
    if (count === list.length) return
    while (list.length > count) {
      const field = list.pop()
      observer.unobserve(field)
      visible.delete(field)
      fields.get(field).dispose()
      fields.delete(field)
      field.remove()
    }
    while (list.length < count) {
      const field = document.createElement("div")
      field.className = "wind-field"
      field.setAttribute("aria-hidden", "true")
      list.push(field)
      scene.append(field)
      fields.set(field, createWind(field, mobile.matches))
      observer.observe(field)
    }
    list.forEach((field, i) => {
      field.style.top = 100 * i / count + "%"
      field.style.height = 100 / count + "%"
    })
  }
  const resize = window.ResizeObserver && new ResizeObserver(entries => {
    for (const entry of entries) layout(entry.target)
  })
  document.querySelectorAll("[data-floral-scene]").forEach(scene => {
    bands.set(scene, [])
    if (resize) resize.observe(scene)
    else layout(scene)
  })

  window.addEventListener("scroll", () => {
    const y = window.scrollY
    if (y === lastY) return
    scrollDirection = y > lastY ? 1 : -1
    lastY = y
    if (!blocked && Math.abs(y - lastDrift) >= window.innerHeight * .3) {
      for (const field of visible) fields.get(field)?.drift(scrollDirection)
      lastDrift = y
    }
  }, { passive: true })

  const selector = "[data-plant]"
  document.querySelectorAll(selector).forEach(observePlant)
  // React can add or remove catalog margins as the customer filters products.
  const grid = document.querySelector(".catalog")
  if (grid) {
    const changed = new MutationObserver(records => {
      for (const record of records) {
        for (const node of [...record.removedNodes, ...record.addedNodes]) {
          if (node.nodeType !== 1) continue
          const items = node.matches(selector) ? [node] : node.querySelectorAll(selector)
          for (const item of items) {
            if (item.isConnected) observePlant(item)
            else {
              stop(item)
              visible.delete(item)
              observer.unobserve(item)
              approaching.unobserve(item)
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
    for (const field of visible) fields.get(field)?.stir(x, y, direction)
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
  new MutationObserver(() => sync()).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] })
  document.addEventListener("visibilitychange", () => sync())
  motion.addEventListener("change", () => sync())
  window.addEventListener("pageshow", () => sync())
  sync()
}

if (!limited && window.IntersectionObserver && window.MutationObserver &&
    window.Element?.prototype.animate && window.Path2D && motion.addEventListener) mount()
