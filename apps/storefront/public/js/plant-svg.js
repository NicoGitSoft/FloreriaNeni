import { createBranches, gustDuration } from "./branch-motion.js"

const folder = "/images/botanical/"
const prints = new Map()
let resources

// Use only same-origin artwork from the generator. Keep the SVG in its own
// tree so repeated illustrations can reuse the same gradient and filter IDs.
async function readPrint(name) {
  const response = await fetch(folder + "acuarela/" + name + ".svg", { redirect: "error" })
  if (!response.ok) throw new Error(name)
  const doc = new DOMParser().parseFromString(await response.text(), "image/svg+xml")
  const svg = doc.documentElement
  if (svg.localName !== "svg" || !svg.matches("svg[viewBox]")) throw new Error(name)
  const allowed = new Set(["title", "defs", "g", "path", "circle", "use", "linearGradient",
    "radialGradient", "stop", "filter", "feTurbulence", "feDisplacementMap", "feColorMatrix", "feComposite"])
  for (const node of [svg, ...svg.querySelectorAll("*")]) {
    if (node !== svg && !allowed.has(node.localName)) throw new Error(name)
    for (const { name: key, value } of node.attributes) {
      if (/^(on|style)|:/.test(key) || key === "href" && !value.startsWith("#") ||
        /url\((?!#)/i.test(value)) throw new Error(name)
    }
  }
  // Keep washes and petal texture local. Filtering the whole composition
  // would turn fine stems into a single bitmap on every frame.
  const layer = svg.querySelector('g[filter="url(#wet)"]')
  layer.removeAttribute("filter")
  layer.setAttribute("opacity", ".94")
  svg.setAttribute("width", "100%")
  svg.setAttribute("height", "100%")
  svg.setAttribute("overflow", name === "pradera" ? "hidden" : "visible")
  return svg
}

const degrees = 180 / Math.PI

// Keep the whole corolla (including the paint beyond a cropped edge) in
// its own SVG viewport. WebKit can then move it without recomputing every
// turbulence filter on each bend. All viewports share the print's <defs>.
function bloomLayer(svg, node, stem) {
  const { width, height } = svg.viewBox.baseVal
  const [, , , , x, y] = stem.base
  // The generator paints around a 100-unit radius with a little overspill.
  const size = 270 * node.transform.baseVal.getItem(2).matrix.a
  const left = x - size / 2, top = y - size / 2
  const layer = svg.cloneNode(false)
  layer.setAttribute("viewBox", `${left} ${top} ${size} ${size}`)
  layer.setAttribute("overflow", "visible")
  Object.assign(layer.style, {
    position: "absolute", opacity: ".94", willChange: "transform",
    left: left / width * 100 + "%", top: top / height * 100 + "%",
    width: size / width * 100 + "%", height: size / height * 100 + "%",
  })
  layer.append(node)
  svg.parentNode.append(layer)
  return () => {
    const dx = (stem.curve[4] - x) / size * 100
    const dy = (stem.curve[5] - y) / size * 100
    layer.style.transform = `translate3d(${dx}%, ${dy}%, 0)`
  }
}

function bind(svg, plant) {
  const stems = [...svg.querySelectorAll("[data-stem]")].map(path => ({
    path, stem: plant.stems[path.dataset.stem],
  }))
  const pieces = [...svg.querySelectorAll("[data-piece]")].map(node => ({
    position: node.transform.baseVal.getItem(0),
    rotation: node.transform.baseVal.getItem(1),
    piece: plant.pieces[node.dataset.piece],
  }))
  const flowers = [...svg.querySelectorAll("[data-bloom]")].map(node =>
    bloomLayer(svg, node, plant.stems[node.dataset.bloom]))
  if (stems.length !== plant.stems.length || pieces.length !== plant.pieces.length ||
      flowers.length !== plant.stems.filter(stem => stem.bloom).length) throw new Error("SVG desactualizado")

  return () => {
    for (const { path, stem } of stems) {
      const [x, y, cx, cy, ex, ey] = stem.curve
      path.setAttribute("d", `M${x} ${y}Q${cx} ${cy} ${ex} ${ey}`)
    }
    for (const { position, rotation, piece } of pieces) {
      position.setTranslate(piece.px, piece.py)
      rotation.setRotate(piece.rotation * degrees, 0, 0)
    }
    for (const move of flowers) move()
  }
}

// Cache only the source. An approaching print does not allocate a second
// drawing, a shadow tree or a frame loop until it enters the viewport.
export async function loadPrint(el) {
  const name = el.dataset.plant
  resources ??= fetch(folder + "brisa/ramas.json").then(response => response.json()).catch(error => {
    resources = undefined
    throw error
  })
  const { tiles, models } = await resources
  if (!Object.hasOwn(models, name)) throw new Error(name)
  if (!prints.has(name)) {
    prints.set(name, readPrint(name).catch(error => {
      prints.delete(name)
      throw error
    }))
  }
  return { source: await prints.get(name), model: models[name], tiles }
}

export async function preparePlant(el) {
  const { source, model, tiles } = await loadPrint(el)
  const svg = document.importNode(source, true)
  const plant = createBranches(model, tiles)
  const host = document.createElement("span")
  host.className = "wind-branches"
  host.attachShadow({ mode: "open" }).append(svg)
  const draw = bind(svg, plant)
  const mirrored = el.closest(".right") || el.hasAttribute("data-mirror")
  const meadow = el.closest(".meadow-bed")
  const gusts = []
  let field
  let last = -Infinity

  function resize() {
    const size = el.clientWidth
    if (meadow) {
      const sign = mirrored ? -1 : 1
      field = { sign, left: (el.offsetLeft + (mirrored ? size : 0)) / meadow.clientWidth,
        width: sign * size / meadow.clientWidth }
    }
    last = -Infinity
  }

  function render(now) {
    if (now - last < (field ? (gusts.length ? .032 : .048) : .015)) return true
    last = now
    while (gusts.length && now - gusts[0].start > gustDuration) gusts.shift()
    plant.pose(now, gusts, field)
    draw()
    return Boolean(field || gusts.length)
  }

  function stir(now, direction, strength) {
    const lastGust = gusts.at(-1)
    const sign = mirrored && !field ? -direction : direction
    if (lastGust && now - lastGust.start < 1.08) {
      // A touch starts before its direction is known. Resolve it during the
      // initial rise, then let the wave pass without restarting on every pixel.
      if (now - lastGust.start < .13) {
        lastGust.direction = sign
        lastGust.strength = Math.max(lastGust.strength, strength)
      }
      return
    }
    gusts.push({ start: now, direction: sign, strength })
  }

  function mount() {
    resize()
    render(performance.now() / 1000)
    el.append(host)
    el.classList.add("wind-live")
  }

  function dispose() {
    el.classList.remove("wind-live")
    host.remove()
  }
  return { mount, resize, render, stir, dispose }
}
