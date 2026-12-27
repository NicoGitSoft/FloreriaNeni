import { galleryPhotos, previewPhoto } from "../apps/storefront/src/lib/productPhotos.ts"
import test from "node:test"
import { setImmediate } from "node:timers/promises"
import { createBranches } from "../apps/storefront/public/js/branch-motion.js"
import { selectFloralTone } from "../apps/storefront/src/lib/floralPalette.ts"
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { runInNewContext } from "node:vm"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const source = file => readFileSync(resolve(root, file), "utf8")
// Load both browser modules in the same isolated fake DOM.
const wind = source("apps/storefront/public/js/botanical-wind.js").replace("export function", "function") +
  "\n" + source("apps/storefront/public/js/floral-scenes.js").replace(/^import .*$/gm, "")

test("studio photos preserve originals and native Medusa media take priority", () => {
  const base = "/images/products/"
  const metadata = { image_1: base + "girasoles-1.jpeg", image_2: base + "girasoles-2.jpeg" }
  const photos = (product = {}) => galleryPhotos({ metadata, ...product }, "https://tienda.test")
  assert.deepEqual(photos(), [1, 2].map(i => base + "estudio/girasoles-" + i + "_IA.webp"))
  const directory = resolve(root, "apps/storefront/public" + base)
  const originals = readdirSync(directory).filter(file => file.endsWith(".jpeg"))
  const masters = readdirSync(resolve(directory, "estudio"))
  assert.deepEqual(masters.sort(), originals.map(file => file.replace(".jpeg", "_IA.webp")).sort())
  for (const file of masters) {
    const original = base + file.replace("_IA.webp", ".jpeg")
    assert.ok(existsSync(resolve(root, "apps/storefront/public" + original)))
    const photo = photos({ metadata: { image_1: original } })[0]
    assert.equal(photo, base + "estudio/" + file)
    assert.equal(previewPhoto(photo), base + "vitrina/" + file)
    assert.ok(existsSync(resolve(root, "apps/storefront/public" + previewPhoto(photo))))
    const bytes = readFileSync(resolve(directory, "estudio", file))
    assert.equal(bytes.toString("ascii", 12, 16), "VP8L")
    const dimensions = bytes.readUInt32LE(21)
    const width = 1 + (dimensions & 0x3fff)
    const height = 1 + ((dimensions >>> 14) & 0x3fff)
    assert.ok(width / height > 1.3, file + " requires lateral bleed")
  }
  assert.equal(previewPhoto("https://example.test/real.jpeg"), "https://example.test/real.jpeg")
  assert.deepEqual(photos({ metadata: { image_1: base + "cucu-mix-1.jpeg" } }),
    [1, 2, 3, 4, 5].map(i => base + "estudio/cucu-mix-" + i + "_IA.webp"))
  assert.deepEqual(photos({ metadata: { ...metadata, fotos_originales: "true" } }), Object.values(metadata))
  const images = [{ url: "/static/3.jpg", rank: 2 }, { url: "http://localhost:9000/static/2.jpg", rank: 1 }]
  assert.deepEqual(photos({ thumbnail: "/static/3.jpg", images }), ["https://tienda.test/static/3.jpg", "https://tienda.test/static/2.jpg"])
  assert.equal(photos({ images })[0], "https://tienda.test/static/2.jpg")
  assert.deepEqual(photos({ images: [{ url: metadata.image_1 }] }), [metadata.image_1])
})

test("every customer page offers the ranunculus SVG and a multi-size ICO", () => {
  for (const page of ["index", "checkout", "opinar"]) {
    const html = source("apps/storefront/src/pages/" + page + ".astro")
    assert.match(html, /href="\/favicon\.svg\?v=bosque"/)
    assert.match(html, /href="\/favicon\.ico\?v=bosque"/)
  }
  for (const name of ["favicon.svg", "images/Logos/Floreria-Neni.svg"]) {
    const svg = source("apps/storefront/public/" + name)
    assert.match(svg, /id="ranunculus"/)
    assert.doesNotMatch(svg, /<(image|script|foreignObject)\b|data:|href="(?!#)/i)
  }
  const icon = source("apps/storefront/public/favicon.svg").trim().split("\n")
  assert.match(icon[1], /<circle [^>]*fill="#203f32"/)
  const flower = icon.slice(2, -1).join("\n")
  const seal = source("apps/storefront/public/images/Logos/Floreria-Neni.svg")
  assert.ok(seal.replace(/^    /gm, "").includes(flower))
  assert.doesNotMatch(flower, /id="(?:initial|vine)"|<circle|<filter/)
  const ico = readFileSync(resolve(root, "apps/storefront/public/favicon.ico"))
  assert.equal(ico.readUInt32LE(0), 65536)
  const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + 16 * i] || 256)
  assert.deepEqual(sizes, [16, 24, 32, 48, 64, 128, 256])
})

test("editorial photos and workshop thumbnails use studio backgrounds", () => {
  const home = source("apps/storefront/src/pages/index.astro")
  const workshop = source("apps/storefront/src/components/Contact.astro")
  assert.match(home, /estudio\/ophelia-1_IA\.webp/)
  assert.match(home, /estudio\/rosas-rosadas-eucalipto-5u_IA\.webp/)
  assert.match(workshop, /vitrina\/" \+ file \+ "_IA\.webp/)
  assert.doesNotMatch(home + workshop, /\.jpeg/)
})

test("home static artwork references resolve to real public assets", () => {
  const home = source("apps/storefront/src/pages/index.astro")
  const all = [...home.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(match => match[1])
  for (const path of all) {
    if (path.startsWith("/#")) continue
    if (path === "/") continue
    assert.ok(existsSync(resolve(root, "apps/storefront/public" + path.split("?")[0])),
      "Missing static asset: " + path)
  }
})

test("React monorepo boundaries preserve Medusa 18 and storefront 19", () => {
  const project = JSON.parse(source("package.json"))
  const storefront = JSON.parse(source("apps/storefront/package.json"))
  const backend = JSON.parse(source("apps/backend/package.json"))
  const lockRoot = source("pnpm-lock.yaml").split("  apps/backend:")[0]
  assert.equal(project.devDependencies.react, undefined)
  assert.equal(project.devDependencies["react-dom"], undefined)
  assert.match(storefront.dependencies.react, /^\^19\./)
  assert.match(storefront.dependencies["react-dom"], /^\^19\./)
  assert.match(backend.devDependencies.react, /^\^18\./)
  assert.doesNotMatch(lockRoot, /^      react:/m)
  assert.doesNotMatch(lockRoot, /^      react-dom:/m)
})

test("checkout never downloads ambient animation", () => {
  const checkout = source("apps/storefront/src/pages/checkout.astro")
  assert.doesNotMatch(checkout, /(?:botanical-wind|floral-scenes)\.js/)
  assert.match(checkout, /class="neni-v3"/)
  assert.match(checkout, /<CheckoutPage client:load/)
})

test("watercolors are stand-alone vectors and every design is in the gallery", () => {
  const folder = "apps/storefront/public/images/botanical/acuarela/"
  const gallery = source(folder + "coleccion.html")
  const files = readdirSync(resolve(root, folder)).filter(name => name.endsWith(".svg"))
  const links = [...gallery.matchAll(/href="([^"]+\.svg)"/g)].map(match => match[1])
  assert.ok(files.length >= 19)
  assert.deepEqual(links.sort(), files.sort())
  const thumbnails = [...gallery.matchAll(/data-plant="([a-z]+)"/g)].map(match => match[1] + ".svg")
  assert.deepEqual(thumbnails.sort(), files)
  const layers = "apps/storefront/public/images/botanical/brisa/"
  const sections = readdirSync(resolve(root, layers)).filter(name => name.endsWith(".svg"))
  assert.equal(sections.length, 41)
  const styles = source(layers + "plantas.css") + source(layers + "brisa.css")
  for (const file of files) assert.ok(styles.includes('data-plant="' + file.slice(0, -4) + '"'), file)
  for (const [, path] of styles.matchAll(/url\("([^"]+\.svg)"\)/g)) {
    assert.ok(existsSync(resolve(root, layers, path)), path)
  }
  for (const path of [folder + "clematide.svg", layers + "clematide-fija.svg"]) {
    const vine = source(path)
    assert.doesNotMatch(vine, /bell-|#jasmine|#malva/)
    assert.equal(vine.match(/href="#clematide"/g)?.length, 2)
  }
  const mixed = new Set(["esquina.svg", "guirnalda.svg", "pradera.svg", "ramillete.svg"])
  const leaves = new Set(["olivo.svg", "sauce.svg"])
  for (const file of files) {
    const kinds = new Set([...source(folder + file).matchAll(/<!-- (?:Flor|Racimo): ([^.]+)\./g)].map(m => m[1]))
    if (mixed.has(file)) assert.ok(kinds.size > 1, file)
    else assert.equal(kinds.size, leaves.has(file) ? 0 : 1, file)
  }
  for (const vine of ["clematide", "enredadera"]) {
    for (const part of ["alta", "baja", "fija"]) {
      const layer = source(layers + vine + "-" + part + ".svg")
      assert.match(layer, /viewBox="0 0 240 1120"/)
      if (part !== "fija") assert.doesNotMatch(layer, /href="#(?:flower|bell|jasmine)/)
    }
  }
  for (const name of [...files.map(file => folder + file), ...sections.map(file => layers + file)]) {
    const svg = source(name)
    assert.match(svg, /<svg [^>]*viewBox="-?\d+ 0 \d+ \d+"/, name)
    assert.match(svg, /<(linear|radial)Gradient /, name)
    assert.doesNotMatch(svg, /<(image|script|foreignObject)\b|data:|href="(?!#)/i, name)
    assert.match(svg, /<!-- Dibujo\./, name)
    if (/-(?:alta|baja|alto|bajo|rama)\.svg$/.test(name)) assert.doesNotMatch(svg, /<!-- Flor: (?!bruma)/)
    for (const [, coords] of svg.matchAll(/<!-- Flor: .+? en \(([^)]+)\)\./g)) {
      if (name.startsWith(folder)) assert.ok(svg.includes(" " + coords + '" fill="none" stroke="url(#stemWash)"'), name + " " + coords)
      assert.ok(svg.includes("translate(" + coords + ")"), name + " " + coords)
    }
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(match => match[1])
    const known = new Set(ids)
    assert.equal(ids.length, known.size, name)
    for (const [, id] of svg.matchAll(/(?:href="#|url\(#)([^")]+)/g)) {
      assert.ok(known.has(id), name + " missing #" + id)
    }
  }
})

const { tiles, models } = JSON.parse(source("apps/storefront/public/images/botanical/brisa/ramas.json"))

test("each connected plant keeps a consistent leaf profile and a single flower type", () => {
  for (const [name, { stems, pieces }] of Object.entries(models)) {
    const svg = source("apps/storefront/public/images/botanical/acuarela/" + name + ".svg")
    const plants = stems.map(() => ({ flowers: new Set(), ratios: [] }))
    const rootOf = i => stems[i].parent ? rootOf(stems[i].parent[0]) : plants[i]
    for (const [, kind, x, y] of svg.matchAll(/<!-- Flor: ([^.]+)\. Unión con el tallo en \((\S+) (\S+)\)\./g)) {
      const i = stems.findIndex(({ curve }) => curve[4] === Number(x) && curve[5] === Number(y))
      assert.notEqual(i, -1, name)
      rootOf(i).flowers.add(kind)
    }
    for (const [i, , tile, , sx, sy] of pieces) {
      if (tiles[tile].startsWith("leaf-")) rootOf(i).ratios.push(Math.abs(sx / sy) * .48)
    }
    for (const { flowers, ratios } of plants) {
      assert.ok(flowers.size <= 1, name)
      // Allow individual variation, but not a switch from willow to olive.
      if (ratios.length) assert.ok(Math.max(...ratios) - Math.min(...ratios) < .12, name)
    }
  }
})

test("every SVG has exactly one vector element per stem, piece and flower tip", () => {
  const renderer = source("apps/storefront/public/js/plant-svg.js")
  assert.doesNotMatch(renderer, /drawImage|getContext|devicePixelRatio/)
  for (const [name, { stems, pieces }] of Object.entries(models)) {
    const svg = source("apps/storefront/public/images/botanical/acuarela/" + name + ".svg")
    const indices = key => [...svg.matchAll(new RegExp('data-' + key + '="(\\d+)"', "g"))]
      .map(match => Number(match[1])).sort((a, b) => a - b)
    assert.deepEqual(indices("stem"), [...stems.keys()], name)
    assert.deepEqual(indices("piece"), [...pieces.keys()], name)
    const blooming = [...stems.keys()].filter(i => stems[i].bloom)
    assert.deepEqual(indices("bloom"), blooming, name)
    assert.equal(blooming.length, [...svg.matchAll(/<!-- Flor: (?!bruma)/g)].length, name)
    for (const i of blooming) {
      const [, , , , x, y] = stems[i].curve
      assert.ok(svg.includes(`data-bloom="${i}" transform="translate(${x} ${y})`), name)
    }
  }
})

test("every stem flexes, joints stay connected and flowers travel with their tips", () => {
  assert.equal(Object.keys(models).length, 19)
  function at(curve, t, axis) {
    return (1 - t) ** 2 * curve[axis] + 2 * t * (1 - t) * curve[axis + 2] + t ** 2 * curve[axis + 4]
  }
  for (const [name, model] of Object.entries(models)) {
    const svg = source("apps/storefront/public/images/botanical/acuarela/" + name + ".svg")
    const plant = createBranches(model, tiles)
    assert.equal(plant.stems.length, svg.match(/stroke="url\(#stemWash\)"/g).length, name)
    const moved = new Set()
    const flowers = new Set()
    const gust = [{ start: 0, direction: 1, strength: 1 }]
    for (let frame = 0; frame <= 90; frame++) {
      plant.pose(frame / 30, gust)
      for (const stem of plant.stems) {
        const { base, curve, parent, bloom } = stem
        if (bloom && Math.hypot(curve[4] - base[4], curve[5] - base[5]) > 1) flowers.add(stem)
        for (const axis of [0, 1]) {
          if (!parent) assert.equal(curve[axis], base[axis], name)
          else assert.ok(Math.abs(curve[axis] - at(plant.stems[parent[0]].curve, parent[1], axis)) < 1e-6)
        }
        if (curve.some((value, i) => Math.abs(value - base[i]) > .05)) moved.add(stem)
      }
      for (const piece of plant.pieces) {
        assert.ok(Math.abs(piece.px - at(piece.stem.curve, piece.t, 0)) < 1e-6)
        assert.ok(Math.abs(piece.py - at(piece.stem.curve, piece.t, 1)) < 1e-6)
        assert.ok(Math.abs(piece.rotation - piece.angle) < .6, name)
      }
    }
    assert.equal(moved.size, plant.stems.length, name)
    assert.equal(flowers.size, plant.stems.filter(stem => stem.bloom).length, name)
    for (const { curve, base } of plant.stems) {
      assert.ok(curve.every((coord, i) => Math.abs(coord - base[i]) < .03), name)
    }
  }
})

test("the garland reuses the fine leaves, while the first branch to bend follows the wind", () => {
  const plant = createBranches(models.guirnalda, tiles)
  plant.pose(0, [])
  const [left, right] = plant.stems
  const leaves = side => plant.pieces.filter(part => part.stem === side)
  assert.equal(leaves(left).length, 13)
  for (const [i, a] of leaves(left).entries()) {
    const b = leaves(right)[i]
    assert.deepEqual([a.tile, a.sx, a.sy], [b.tile, b.sx, b.sy])
    assert.ok(Math.abs(a.px + b.px - 850) < .02)
    assert.ok(Math.abs(a.py + b.py - 228) < .02)
  }
  for (const direction of [-1, 1]) {
    const [near, far] = direction > 0 ? [left, right] : [right, left]
    const gust = [{ direction, strength: 1, start: 0 }]
    plant.pose(.47, gust)
    assert.ok(Math.abs(near.curve[5] - near.base[5]) > Math.abs(far.curve[5] - far.base[5]) + 1)
    plant.pose(.89, gust)
    for (const stem of [near, far]) assert.ok((stem.curve[5] - stem.base[5]) * direction < 0)
  }
})

test("a gesture reaches every meadow stem in addition to the ambient wind", () => {
  for (const [name, left, width] of [
    ["pradera", 0, 1], ["sauce", .107, .113], ["olivo", .274, .138],
    ["sauce", .547, -.117], ["olivo", .614, .131],
  ]) {
    const field = { left, width, sign: Math.sign(width) }
    const plant = createBranches(models[name], tiles)
    for (const direction of [1, -1]) {
      const moved = new Set()
      for (let t = .25; t < 1.7; t += .1) {
        plant.pose(t, [], field)
        const ambient = plant.stems.map(stem => stem.curve.slice())
        plant.pose(t, [{ start: 0, direction, strength: 1 }], field)
        plant.stems.forEach(({ curve }, i) => {
          if (curve.some((v, j) => Math.abs(v - ambient[i][j]) > .025)) moved.add(i)
        })
      }
      assert.equal(moved.size, plant.stems.length, name)
    }
  }
})

function bootWind({ reduced = false, touch = false, meadow = false, cores = 8, saveData = false } = {}) {
  const calls = { animations: [], pixels: 0, motes: 0, gusts: [] }
  const stops = () => ({ addColorStop() {} })
  const ctx = {
    translate() {}, clip() {}, fill() {}, stroke() {}, fillRect() {},
    createLinearGradient: stops, createRadialGradient: stops,
  }
  function animate(frames, timing) {
    const anim = {
      frames, timing, node: this, playState: "running",
      play() { this.playState = "running" }, pause() { this.playState = "paused" },
      cancel() { this.playState = "idle" },
    }
    calls.animations.push(anim)
    return anim
  }
  const plant = {
    closest: () => meadow ? field : null,
    getBoundingClientRect: () => ({ left: 50, right: 120, top: 30, bottom: 100 }),
  }
  const field = {
    style: {}, setAttribute() {},
    getBoundingClientRect: () => ({ left: 0, right: 1000, top: 0, bottom: 720 }),
    append(node) {
      if (node.className) calls.motes++
      else calls.pixels += node.width * node.height
    },
    replaceChildren() { calls.pixels = calls.motes = 0 },
  }
  const motion = { matches: reduced, addEventListener(name, cb) { calls.motion = cb } }
  const document = {
    hidden: false,
    querySelector(selector) {
      return selector === "dialog[open]" && calls.dialog ? {} : null
    },
    querySelectorAll(selector) {
      if (selector === "[data-floral-scene]" && !meadow) return [{ clientHeight: 720, append() {} }]
      return selector === "[data-plant]" ? [plant] : []
    },
    createElement(tag) { return tag === "div" ? field : { style: {}, getContext() { return ctx }, animate } },
    addEventListener(name, cb) { calls[name] = cb },
  }
  const window = {
    matchMedia(query) { return query.includes("reduced-motion") ? motion : { matches: touch } },
    navigator: { hardwareConcurrency: cores, connection: { saveData } },
    Element: { prototype: { animate } }, Path2D: class {},
    MutationObserver: class { constructor(cb) { calls.change = cb } observe() {} },
    IntersectionObserver: class {
      constructor(cb, options) {
        this.cb = cb
        if (options.threshold) calls.intersection = cb
      }
      observe(target) { this.cb([{ target, isIntersecting: true, intersectionRatio: 1 }]) }
      unobserve() {}
    },
    scrollY: 0, innerHeight: 720, innerWidth: 1000,
    addEventListener(name, cb) { calls[name] = cb },
  }
  runInNewContext(wind, {
    document, window, ...window,
    requestAnimationFrame(cb) { calls.raf = cb; return 1 },
    performance: { now: () => 50 },
    async loadPrint() { calls.loaded = true },
    async preparePlant() {
      return {
        mount() { calls.mounted = true }, dispose() { calls.mounted = false },
        render() { calls.frames++; return meadow },
        stir(now, direction) { calls.direction = direction; calls.gusts.push(direction) },
      }
    },
  }, { timeout: 2000 })
  calls.frames = 0
  calls.tick = () => {
    const fn = calls.raf
    calls.raf = undefined
    fn(100)
  }
  return { calls, document, motion, window, plant, field }
}

const gesture = { clientX: 80, clientY: 60, timeStamp: 40 }

test("a gesture reuses at most two touch petals or three mouse petals", () => {
  for (const touch of [true, false]) {
    const { calls, document } = bootWind({ touch })
    const ambient = touch ? 11 : 19
    assert.equal(calls.motes, ambient)
    const count = touch ? 2 : 3
    assert.equal(calls.pixels, 0)
    calls.pointermove({ clientX: 400, clientY: 800 })
    calls.tick()
    assert.equal(calls.pixels, 0)
    calls.pointerdown(gesture)
    calls.pointermove(gesture)
    calls.tick()
    assert.equal(calls.pixels, 112 * 112 * count)
    assert.equal(calls.animations.length, ambient + count)
    document.hidden = true
    calls.visibilitychange()
    assert.ok(calls.animations.every(anim => anim.playState === "idle"))
    document.hidden = false
    calls.visibilitychange()
    calls.pointermove(gesture)
    calls.tick()
    assert.equal(calls.animations.length, (count + ambient) * 2)
    assert.equal(calls.motes, ambient)
    assert.equal(calls.pixels, 112 * 112 * count)
  }
})

test("local pollen grows independently behind the page and releases offscreen", () => {
  const { calls, field } = bootWind()
  const points = calls.animations.filter(a => a.node.className.includes("gleam"))
  assert.equal(points.length, 10)
  assert.equal(new Set(points.map(a => a.frames[1].offset)).size, points.length)
  for (const { node, frames } of calls.animations) {
    assert.match(node.style.top, /%$/)
    assert.match(node.style.left, /%$/)
    for (const { transform } of frames) assert.doesNotMatch(transform, /vh|vw/)
    if (node.className.includes("gleam")) assert.ok(parseFloat(node.style.width) <= 3)
  }
  const css = source("apps/storefront/src/styles/v3-refinements.css")
  const layer = css.match(/\.wind-field \{([^}]+)\}/)[1]
  assert.match(layer, /position: absolute/)
  assert.match(layer, /z-index: -/)
  assert.match(layer, /pointer-events: none/)
  assert.doesNotMatch(css, /neni-glimmer|\.gleam::/)
  calls.intersection([{ target: field, isIntersecting: false }])
  assert.equal(calls.motes, 0)
  assert.ok(calls.animations.every(a => a.playState === "idle"))
  calls.intersection([{ target: field, isIntersecting: true }])
  assert.equal(calls.motes, 19)
})

test("entering from either edge stirs once and scrolling reuses the same ornaments", async () => {
  const { calls, window, plant } = bootWind()
  const enter = async () => {
    calls.intersection([{ target: plant, isIntersecting: true }])
    await setImmediate()
  }
  const scroll = y => { window.scrollY = y; calls.scroll() }
  await setImmediate()
  assert.deepEqual(calls.gusts, [1])
  calls.tick()
  scroll(360)
  await enter()
  assert.equal(calls.raf, undefined)
  assert.deepEqual(calls.gusts, [1])
  assert.equal(calls.animations.length, 19)
  calls.intersection([{ target: plant, isIntersecting: false }])
  calls.animations[3].playState = "finished"
  scroll(700)
  calls.intersection([{ target: plant, isIntersecting: true, intersectionRatio: .04 }])
  await setImmediate()
  assert.deepEqual(calls.gusts, [1])
  await enter()
  assert.equal(calls.motes, 19)
  assert.equal(calls.animations.length, 20)
  calls.intersection([{ target: plant, isIntersecting: false }])
  scroll(10)
  await enter()
  assert.deepEqual(calls.gusts, [1, 1, -1])
  calls.dialog = true
  calls.change()
  calls.dialog = false
  calls.change()
  await setImmediate()
  assert.deepEqual(calls.gusts, [1, 1, -1])
})

test("mouse and touch stir nearby leaves and the clock stops after settling", async () => {
  const { calls } = bootWind()
  await setImmediate()
  calls.tick() // Let the entry gust settle before testing a new gesture.
  calls.frames = 0
  calls.pointermove({ clientX: 612, clientY: 55, timeStamp: 10 })
  calls.tick()
  assert.equal(calls.frames, 0)
  calls.touchmove({ touches: [gesture, gesture] })
  assert.equal(calls.raf, undefined)
  calls.touchmove({ touches: [gesture], timeStamp: 50 })
  calls.tick()
  assert.equal(calls.direction, -1)
  assert.equal(calls.frames, 1)
  assert.equal(calls.raf, undefined)
  calls.dialog = true
  calls.change()
  calls.pointerdown(gesture)
  assert.equal(calls.mounted, false)
  assert.equal(calls.raf, undefined)
})

test("the meadow moves by itself only when visible, without petals", async () => {
  const { calls, plant, document } = bootWind({ meadow: true })
  await setImmediate()
  calls.tick()
  assert.equal(calls.frames, 1)
  assert.equal(calls.pixels, 0)
  // Input is well outside this sprig but inside the shared bed.
  calls.pointermove({ clientX: 710, clientY: 64, timeStamp: 30 })
  calls.tick()
  // On the right, the first move blows towards the left.
  assert.deepEqual(calls.gusts, [1, -1])
  calls.intersection([{ target: plant, isIntersecting: false }])
  calls.tick()
  assert.equal(calls.raf, undefined)
  calls.intersection([{ target: plant, isIntersecting: true }])
  await setImmediate()
  calls.tick()
  assert.equal(calls.frames, 3)
  document.hidden = true
  calls.visibilitychange()
  assert.equal(calls.mounted, false)
  document.hidden = false
  calls.visibilitychange()
  await setImmediate()
  assert.equal(calls.mounted, true)
})

test("low resource or data saver mode keeps the drawings static", () => {
  for (const options of [{ cores: 2 }, { saveData: true }]) {
    const { calls } = bootWind({ ...options, meadow: true })
    assert.equal(calls.pointermove, undefined)
    assert.equal(calls.animations.length, 0)
  }
})

test("reduced motion avoids canvases and releases existing animations", async () => {
  const { calls, motion } = bootWind({ reduced: true })
  assert.equal(calls.motes, 0)
  assert.equal(calls.loaded, undefined)
  calls.pointerdown(gesture)
  assert.equal(calls.pixels, 0)
  motion.matches = false
  calls.motion()
  await setImmediate()
  calls.pointermove(gesture)
  calls.tick()
  assert.ok(calls.pixels > 0)
  motion.matches = true
  calls.motion()
  assert.equal(calls.motes, 0)
  assert.equal(calls.pixels, 0)
  assert.equal(calls.mounted, false)
  assert.ok(calls.animations.every(anim => anim.playState === "idle"))
})

test("B3 product artwork stays rectangular with an offset frame", () => {
  const styles = source("apps/storefront/src/styles/v3-refinements.css")
  const productGrid = source("apps/storefront/src/components/ProductGrid.tsx")
  assert.match(styles, /\.product-card \.product-card__media\s*\{/)
  assert.match(styles, /border-radius: 3px 34px 3px 26px/)
  assert.match(styles, /\.product-card__visual::before/)
  assert.match(productGrid, /className="product-card__visual"/)
})

test("B3 colour harmony analyses photograph pixels, without fake fixed product prices", () => {
  const palette = source("apps/storefront/src/lib/floralPalette.ts")
  const productGrid = source("apps/storefront/src/components/ProductGrid.tsx")
  assert.match(palette, /getImageData/)
  assert.match(palette, /chroma/)
  assert.match(palette, /hue/)
  assert.match(productGrid, /onLoad=\{event => captureTone/)
  assert.match(productGrid, /getProductPrice\(product\)/)
})

test("petal pixels outweigh wrapping and foliage in a bouquet photo", () => {
  const pixels = new Uint8ClampedArray(32 * 32 * 4)
  function photo(petal) {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const center = Math.hypot(x - 16, y - 13) <= 7
        pixels.set([...(center ? petal : y > 17 ? [110, 145, 24] : [205, 151, 104]), 255], (y * 32 + x) * 4)
      }
    }
    return selectFloralTone(pixels, 32, 32)
  }
  const pink = photo([229, 74, 159])
  const gold = photo([245, 200, 30])
  assert.ok(pink && gold)
  for (const part of ["ink", "frame", "wash"]) assert.notEqual(pink[part], gold[part])
  assert.equal(selectFloralTone(new Uint8ClampedArray(4), 1, 1), null)
})

test("the meadow has four extra sprigs while the quick view stays still", () => {
  const home = source("apps/storefront/src/pages/index.astro")
  const products = source("apps/storefront/src/components/ProductGrid.tsx")
  const scenes = source("apps/storefront/public/js/floral-scenes.js")
  assert.match(home, /data-floral-scene/)
  assert.match(home, /floral-scenes\.js/)
  assert.doesNotMatch(products, /data-floral-scene/)
  assert.match(home, /class="meadow" data-plant="pradera"/)
  assert.doesNotMatch(home, /Pausar brisa|Activar brisa|data-wind-toggle/)
  assert.equal((home.match(/class="meadow-stem" data-plant="(?:sauce|olivo)"/g) ?? []).length, 4)
  assert.match(products, /neni-quick-dialog__ornament/)
  assert.match(scenes, /pointerdown/)
  assert.match(scenes, /prefers-reduced-motion/)
  assert.match(scenes, /IntersectionObserver/)
})

test("B3 ornament has exactly two leaves and no extra lower branch", () => {
  const art = source("apps/storefront/public/images/botanical/atelier-bloom.svg")
  assert.match(art, /EXACTLY two symmetrical/)
  assert.equal((art.match(/fill="#B4B99C"/g) ?? []).length, 2)
  assert.doesNotMatch(art, /57 368/)
})
