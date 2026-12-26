import test from "node:test"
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
  "\n" + source("apps/storefront/public/js/floral-scenes.js").replace(/^import .*$/m, "")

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
  assert.ok(files.length >= 15)
  assert.deepEqual(links.sort(), files.sort())
  const thumbnails = [...gallery.matchAll(/data-plant="([a-z]+)"/g)].map(match => match[1] + ".svg")
  assert.deepEqual(thumbnails.sort(), files)
  const layers = "apps/storefront/public/images/botanical/brisa/"
  const sections = readdirSync(resolve(root, layers)).filter(name => name.endsWith(".svg"))
  assert.equal(sections.length, 31)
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
    const kinds = new Set([...source(folder + file).matchAll(/<!-- Flor: ([^.]+)\./g)].map(m => m[1]))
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
    if (/-(?:alta|baja|alto|bajo|rama)\.svg$/.test(name)) assert.doesNotMatch(svg, /<!-- Flor:/)
    for (const [, coords] of svg.matchAll(/<!-- Flor: .+? en \(([^)]+)\)\./g)) {
      assert.ok(svg.includes(" " + coords + '" fill="none" stroke="url(#stemWash)"'), name + " " + coords)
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

function bootWind({ reduced = false, touch = false, meadow = false, cores = 8, saveData = false } = {}) {
  const calls = { animations: [], pixels: 0 }
  const stops = () => ({ addColorStop() {} })
  const ctx = {
    translate() {}, clip() {}, fill() {}, stroke() {}, fillRect() {},
    createLinearGradient: stops, createRadialGradient: stops,
  }
  function animate(frames) {
    const anim = {
      frames, playState: "running",
      play() { this.playState = "running" }, pause() { this.playState = "paused" },
      cancel() { this.playState = "idle" },
    }
    calls.animations.push(anim)
    return anim
  }
  const plant = {
    classList: new Set(), closest: () => null,
    style: { setProperty(key, value) { this[key] = value } },
    getBoundingClientRect: () => ({ left: 50, right: 120, top: 30, bottom: 100 }),
  }
  plant.classList.contains = plant.classList.has
  plant.classList.remove = plant.classList.delete
  const field = {
    classList: { remove() {} },
    getBoundingClientRect: () => ({ left: 0, right: 1000, top: 0, bottom: 720 }),
    append(canvas) { calls.pixels += canvas.width * canvas.height },
    replaceChildren() { calls.pixels = 0 },
  }
  const host = {
    querySelector() { return field },
    querySelectorAll() { return meadow ? [{ dataset: { bend: "3.5" }, animate }] : [] },
    hasAttribute(attr) { return meadow && attr === "data-foliage-only" },
  }
  const motion = { matches: reduced, addEventListener(name, cb) { calls.motion = cb } }
  const document = {
    hidden: false,
    querySelector(selector) { return selector === "dialog[open]" && calls.dialog ? {} : null },
    querySelectorAll(selector) { return selector === "[data-plant]" ? [plant] : [host] },
    createElement() { return { style: {}, getContext() { return ctx }, animate } },
    addEventListener(name, cb) { calls[name] = cb },
  }
  const window = {
    matchMedia(query) { return query.includes("reduced-motion") ? motion : { matches: touch } },
    navigator: { hardwareConcurrency: cores, connection: { saveData } },
    Element: { prototype: { animate } }, Path2D: class {},
    MutationObserver: class { constructor(cb) { calls.change = cb } observe() {} },
    IntersectionObserver: class {
      constructor(cb) { calls.intersection = cb }
      observe(target) { calls.intersection([{ target, isIntersecting: true }]) }
    },
    addEventListener() {},
  }
  runInNewContext(wind, {
    document, window, ...window,
    requestAnimationFrame(cb) { cb(); return 0 },
    setTimeout(cb) { calls.settle = cb; return 1 },
    clearTimeout() {},
  }, { timeout: 2000 })
  return { calls, document, motion, field, plant }
}

const gesture = { clientX: 80, clientY: 60 }

test("a gesture reuses at most two touch petals or three mouse petals", () => {
  for (const touch of [true, false]) {
    const { calls, field } = bootWind({ touch })
    const count = touch ? 2 : 3
    assert.equal(calls.pixels, 0)
    calls.pointermove({ clientX: 400, clientY: 800 })
    assert.equal(calls.pixels, 0)
    calls.pointerdown(gesture)
    calls.pointermove(gesture)
    assert.equal(calls.pixels, 112 * 112 * count)
    assert.equal(calls.animations.length, count)
    calls.intersection([{ target: field, isIntersecting: false }])
    assert.ok(calls.animations.every(anim => anim.playState === "idle"))
    calls.intersection([{ target: field, isIntersecting: true }])
    calls.pointermove(gesture)
    assert.equal(calls.animations.length, count * 2)
    assert.equal(calls.pixels, 112 * 112 * count)
  }
})

test("mouse and touch stir only nearby leaves, then settle without trapping scroll", () => {
  const { calls, plant } = bootWind()
  const bending = () => plant.classList.has("is-breezy")
  calls.pointermove({ clientX: 612, clientY: 55 })
  assert.ok(!bending())
  calls.touchmove({ touches: [gesture, gesture] })
  assert.ok(!bending())
  calls.touchmove({ touches: [gesture] })
  assert.ok(bending())
  assert.equal(plant.style["--direction"], -1)
  calls.settle()
  assert.ok(!bending())
  calls.pointermove(gesture)
  assert.ok(bending())
  calls.dialog = true
  calls.change()
  calls.pointerdown(gesture)
  assert.ok(!bending())
})

test("only visible foliage loops in the meadow, without petals", () => {
  const { calls, field, document } = bootWind({ meadow: true })
  calls.pointermove(gesture)
  assert.equal(calls.pixels, 0)
  assert.equal(calls.animations.length, 1)
  const [stem] = calls.animations
  for (const frame of stem.frames) assert.match(frame.transform, /^skewX\(/)
  calls.intersection([{ target: field, isIntersecting: false }])
  assert.equal(stem.playState, "paused")
  calls.intersection([{ target: field, isIntersecting: true }])
  assert.equal(stem.playState, "running")
  document.hidden = true
  calls.visibilitychange()
  assert.equal(stem.playState, "paused")
  document.hidden = false
  calls.visibilitychange()
  assert.equal(stem.playState, "running")
})

test("low resource or data saver mode keeps the drawings static", () => {
  for (const options of [{ cores: 2 }, { saveData: true }]) {
    const { calls } = bootWind({ ...options, meadow: true })
    assert.equal(calls.pointermove, undefined)
    assert.equal(calls.animations.length, 0)
  }
})

test("reduced motion avoids canvases and releases existing animations", () => {
  const { calls, motion, plant } = bootWind({ reduced: true })
  calls.pointerdown(gesture)
  assert.equal(calls.pixels, 0)
  motion.matches = false
  calls.motion()
  calls.pointermove(gesture)
  assert.ok(calls.pixels > 0)
  motion.matches = true
  calls.motion()
  assert.equal(calls.pixels, 0)
  assert.ok(!plant.classList.has("is-breezy"))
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

test("the meadow and quick view stay still while the foreground foliage moves", () => {
  const home = source("apps/storefront/src/pages/index.astro")
  const products = source("apps/storefront/src/components/ProductGrid.tsx")
  const scenes = source("apps/storefront/public/js/floral-scenes.js")
  assert.match(home, /data-floral-scene/)
  assert.match(home, /floral-scenes\.js/)
  assert.doesNotMatch(products, /data-floral-scene/)
  assert.match(home, /class="meadow" src="[^"]+pradera\.svg"/)
  assert.doesNotMatch(home, /pradera-|ramillete-flores\.svg" data-bend/)
  assert.equal((home.match(/data-bend=/g) ?? []).length, 4)
  assert.doesNotMatch(home, /Pausar brisa|Activar brisa|data-wind-toggle/)
  assert.equal((home.match(/class="meadow-stem" data-bend="[^"]+" src="[^"]+\/(?:sauce|olivo)\.svg"/g) ?? []).length, 4)
  assert.doesNotMatch(home, /<img class="meadow"[^>]*data-bend/)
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
