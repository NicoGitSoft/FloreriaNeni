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
    assert.match(html, /href="\/favicon\.svg\?v=corola2"/)
    assert.match(html, /href="\/favicon\.ico\?v=corola2"/)
  }
  for (const name of ["favicon.svg", "images/Logos/Floreria-Neni.svg"]) {
    const svg = source("apps/storefront/public/" + name)
    assert.match(svg, /id="ranunculus"/)
    assert.doesNotMatch(svg, /<(image|script|foreignObject)\b|data:|href="(?!#)/i)
  }
  const flower = source("apps/storefront/public/favicon.svg").trim().split("\n").slice(1, -1).join("\n")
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
  const thumbnails = [...gallery.matchAll(/src="([^"]+\.svg)"/g)].map(match => match[1])
  assert.deepEqual(thumbnails.sort(), files)
  const layers = "apps/storefront/public/images/botanical/brisa/"
  const sections = readdirSync(resolve(root, layers)).filter(name => name.endsWith(".svg"))
  assert.equal(sections.length, 13)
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
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(match => match[1])
    const known = new Set(ids)
    assert.equal(ids.length, known.size, name)
    for (const [, id] of svg.matchAll(/(?:href="#|url\(#)([^")]+)/g)) {
      assert.ok(known.has(id), name + " missing #" + id)
    }
  }
})

function bootWind(reduced, touch = false, meadow = false, catalog = false) {
  const calls = { animations: [], pixels: 0 }
  const stops = () => ({ addColorStop() {} })
  const ctx = {
    translate() {}, clip() {}, fill() {}, stroke() {}, fillRect() {},
    createLinearGradient: stops, createRadialGradient: stops,
  }
  function animate(frames) {
    const anim = {
      frames, state: "running",
      play() { this.state = "running" }, pause() { this.state = "paused" },
      cancel() { this.state = "idle" },
    }
    calls.animations.push(anim)
    return anim
  }
  const field = {
    clientHeight: 730, animate,
    getBoundingClientRect: () => ({ left: 0, width: 1000 }),
    append(canvas) { calls.pixels += canvas.width * canvas.height },
    replaceChildren() { calls.pixels = 0 },
  }
  const host = {
    querySelector() { return field }, querySelectorAll() { return [{ dataset: { bend: "1.65" }, animate }] },
    hasAttribute(attr) { return !catalog && attr === (meadow ? "data-foliage-only" : "data-botanical-wind") },
    matches(selector) { return catalog && selector === ".catalog" },
    addEventListener(name, cb) { (calls[name] ??= []).push(cb) },
  }
  const motion = { matches: reduced, addEventListener(name, cb) { calls.motion = cb } }
  const document = {
    hidden: false, querySelector() { return null }, querySelectorAll() { return [host] },
    createElement() { return { style: {}, getContext() { return ctx }, animate } },
    addEventListener(name, cb) { calls.visibility = cb },
  }
  const window = {
    matchMedia(query) { return query.includes("reduced-motion") ? motion : { matches: touch } },
    addEventListener() {},
  }
  runInNewContext(wind, {
    document, window, Path2D: class {},
    MutationObserver: class { observe() {} },
    ResizeObserver: class { observe() {} },
    IntersectionObserver: class {
      constructor(cb) { calls.intersection = cb }
      observe() {}
    },
  }, { timeout: 2000 })
  calls.intersection([{ isIntersecting: true }])
  return { calls, document, motion, animate }
}

test("wind paints small petals once and only bends foliage slightly", () => {
  for (const touch of [true, false]) {
    const { calls } = bootWind(false, touch)
    const count = touch ? 5 : 9
    assert.equal(calls.pixels, 112 * 112 * count)
    assert.equal(calls.animations.length, count + 1)
    const branch = calls.animations.at(-1)
    for (const frame of branch.frames) assert.ok(Math.abs(parseFloat(frame.transform.slice(7))) < 2)
    calls.intersection([{ isIntersecting: false }])
    assert.ok(calls.animations.every(anim => anim.state === "paused"))
    calls.intersection([{ isIntersecting: true }])
    assert.equal(calls.animations.length, count + 1)
    assert.ok(calls.animations.every(anim => anim.state === "running"))
  }
})

test("a mouse pass bends two catalog twigs once, never the flowers or a touch target", () => {
  const { calls, animate, motion } = bootWind(false, false, false, true)
  const twigs = []
  const twig = {
    animate(frames) {
      const anim = animate(frames)
      twigs.push(anim)
      return anim
    },
    getAnimations: () => [],
  }
  const vine = {
    animate, closest: () => null,
    querySelectorAll(selector) {
      assert.equal(selector, ".twig")
      return [twig, twig]
    },
  }
  const move = pointerType => calls.pointermove.forEach(cb =>
    cb({ pointerType, target: { closest: () => vine }, movementX: 1, clientX: 42 }))
  move("touch")
  move("pen")
  assert.equal(twigs.length, 0)
  move("mouse")
  move("mouse")
  assert.equal(twigs.length, 2)
  for (const anim of twigs) {
    assert.equal(anim.frames.at(-1).transform, "skewX(0deg)")
    for (const frame of anim.frames) assert.match(frame.transform, /^skewX\(/)
  }
  motion.matches = true
  calls.motion()
  assert.ok(twigs.every(anim => anim.state === "idle"))
  move("mouse")
  assert.equal(twigs.length, 2)
})

test("the meadow flexes foliage without creating any more petals", () => {
  const { calls, motion } = bootWind(false, true, true)
  assert.equal(calls.pixels, 0)
  assert.equal(calls.animations.length, 1)
  for (const frame of calls.animations[0].frames) assert.match(frame.transform, /^skewX\(/)
  calls.intersection([{ isIntersecting: false }])
  assert.equal(calls.animations[0].state, "paused")
  motion.matches = true
  calls.motion()
  assert.equal(calls.animations[0].state, "idle")
})

test("reduced motion avoids allocating canvases and releases existing animations", () => {
  assert.equal(bootWind(true).calls.pixels, 0)
  const { calls, motion } = bootWind(false)
  motion.matches = true
  calls.motion()
  assert.equal(calls.pixels, 0)
  assert.ok(calls.animations.every(anim => anim.state === "idle"))
})

test("hidden tab pauses wind until visible again", () => {
  const { calls, document } = bootWind(false)
  document.hidden = true
  calls.visibility()
  assert.ok(calls.animations.every(anim => anim.state === "paused"))
  document.hidden = false
  calls.visibility()
  assert.ok(calls.animations.every(anim => anim.state === "running"))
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
  assert.equal((home.match(/data-bend=/g) ?? []).length, 6)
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
