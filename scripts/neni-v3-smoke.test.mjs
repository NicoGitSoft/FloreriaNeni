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

test("home static artwork references resolve to real public assets", () => {
  const home = source("apps/storefront/src/pages/index.astro")
  const all = [...home.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(match => match[1])
  for (const path of all) {
    if (path.startsWith("/#")) continue
    if (path === "/") continue
    assert.ok(existsSync(resolve(root, "apps/storefront/public" + path)),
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
  assert.ok(files.length >= 9)
  assert.deepEqual(links.sort(), files.sort())
  const layers = "apps/storefront/public/images/botanical/brisa/"
  const sections = readdirSync(resolve(root, layers)).filter(name => name.endsWith(".svg"))
  assert.equal(sections.length, 7)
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

function bootWind(reduced, touch = false) {
  const calls = { scheduled: 0, cancelled: 0, cleared: 0, fills: 0, listeners: {}, media: {} }
  class Element {
    getBoundingClientRect() { return { width: 900, height: 600, left: 0, top: 0 } }
    addEventListener(name, listener) { calls.listeners["host:" + name] = listener }
    removeEventListener() {}
  }
  const layer = { dataset: { bend: "4" }, style: { removeProperty(key) { delete this[key] } } }
  const stops = () => ({ addColorStop() {} })
  const draw = {
    setTransform() {}, clearRect() { calls.cleared++ }, drawImage() { calls.fills++ },
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    clip() {}, fill() {}, stroke() {}, fillRect() {},
    createLinearGradient: stops, createRadialGradient: stops,
  }
  class Canvas extends Element {
    getContext() { return draw }
  }
  const canvas = new Canvas()
  const host = Object.assign(new Element(), {
    querySelector() { return canvas }, querySelectorAll() { return [layer] },
    hasAttribute() { return true }, isConnected: true,
  })
  const motion = { matches: reduced, addEventListener(name, cb) { calls.media.motion = cb }, removeEventListener() {} }
  const coarse = { matches: touch, addEventListener() {}, removeEventListener() {} }
  const document = { hidden: false, querySelector() { return null }, querySelectorAll() { return [host] },
    createElement() { return new Canvas() },
    addEventListener(name, cb) { calls.listeners["document:" + name] = cb },
    removeEventListener() {} }
  const window = {
    devicePixelRatio: 1,
    matchMedia(query) { return query.includes("reduced-motion") ? motion : coarse },
    addEventListener(name, cb) { calls.listeners["window:" + name] = cb },
  }
  runInNewContext(wind, {
    document, window, HTMLDialogElement: class {}, Path2D: class {},
    MutationObserver: class { observe() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class {
      constructor(cb) { calls.intersection = cb }
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame(cb) { calls.frame = cb; calls.scheduled++; return calls.scheduled },
    cancelAnimationFrame() { calls.cancelled++ },
    Math,
  }, { timeout: 2000 })
  calls.intersection([{ isIntersecting: true }])
  return { calls, document, motion, layer }
}

test("ambient Canvas schedules a frame when motion is allowed", () => {
  const { calls } = bootWind(false)
  assert.equal(calls.scheduled, 1)
})

test("hero paints eight watercolor petals for touch, fifteen for a fine pointer", () => {
  for (const touch of [true, false]) {
    const { calls } = bootWind(false, touch)
    calls.frame(16)
    assert.equal(calls.fills, touch ? 8 : 15)
  }
})

test("wind moves branch layers, stops off screen and clears rotation on reduced motion", () => {
  const { calls, motion, layer } = bootWind(false)
  calls.frame(16)
  calls.frame(32)
  assert.notEqual(parseFloat(layer.style.rotate), 0)
  calls.intersection([{ isIntersecting: false }])
  assert.equal(calls.cancelled, 1)
  motion.matches = true
  calls.media.motion()
  assert.equal(layer.style.rotate, undefined)
})

test("reduced motion disables ambient Canvas without scheduling frames", () => {
  const { calls } = bootWind(true)
  assert.equal(calls.scheduled, 0)
  assert.ok(calls.cleared >= 1)
})

test("hidden tab cancels active frame, resuming on visibility", () => {
  const { calls, document } = bootWind(false)
  document.hidden = true
  calls.listeners["document:visibilitychange"]()
  assert.equal(calls.cancelled, 1)
  document.hidden = false
  calls.listeners["document:visibilitychange"]()
  assert.equal(calls.scheduled, 2)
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

test("B3 modal and catalog have scoped background wind scenes", () => {
  const home = source("apps/storefront/src/pages/index.astro")
  const products = source("apps/storefront/src/components/ProductGrid.tsx")
  const scenes = source("apps/storefront/public/js/floral-scenes.js")
  assert.match(home, /data-floral-scene/)
  assert.match(home, /floral-scenes\.js/)
  assert.match(products, /data-floral-scene/)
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
