// Original artwork for Neni. Generate the stand-alone SVGs offline with Node.
// Each organ is painted in local coordinates. (0, 0) is its attachment point.
import { writeFileSync, mkdirSync } from "node:fs"

const output = new URL("../apps/storefront/public/images/botanical/acuarela/", import.meta.url)
mkdirSync(output, { recursive: true })
const layers = new URL("../brisa/", output)
mkdirSync(layers, { recursive: true })

let seed
function between(min, max) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return min + ((max - min) * seed) / 4294967296
}

const n = (x) => Math.round(x * 100) / 100
const repeat = (count, render) => Array.from({ length: count }, (_, i) => render(i)).join("")
const point = (x, y) => n(x) + " " + n(y)
const group = (attrs, body) => `<g ${attrs}>${body}</g>\n`
const place = (x, y, angle, sx, sy, body) =>
  group(`transform="translate(${point(x, y)}) rotate(${n(angle)}) scale(${point(sx, sy)})"`, body)
const paint = (d, fill, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${n(opacity)}"/>\n`
const ink = (d, color, width, opacity) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width)}" opacity="${n(opacity)}"/>\n`
const dot = (x, y, r, color, opacity = 1) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${color}" opacity="${n(opacity)}"/>`
const pigment = (name) => `url(#${name})`
const pigments = {
  coral: ["#651333", "#d43a4b", "#ff8067", "#ffdab4"],
  ivory: ["#b47028", "#e8b97e", "#f9eadd", "#fffcf2"],
  lilac: ["#462458", "#9063b0", "#d79cd3", "#fff0f5"],
  porcelain: ["#a75032", "#c87779", "#ffcbb9", "#fffbec"],
  cielo: ["#233c76", "#3967ae", "#7fb8e3", "#e5f7ff"],
  indigo: ["#160b3f", "#433783", "#889ad4", "#e6edff"],
  iris: ["#301045", "#71379e", "#c5a7e0", "#f5def1"],
  rose: ["#671637", "#ae3e69", "#e894ab", "#ffe5da"],
  peach: ["#903040", "#da6b6f", "#f8b58f", "#fff1c6"],
  sage: ["#364740", "#507266", "#a7b597", "#ece6ba"],
  teal: ["#2c3555", "#46657a", "#98b5b2", "#e9e7cc"],
  honey: ["#763623", "#b9712e", "#f9c65c", "#fff6c5"],
  plum: ["#321736", "#784164", "#ae709e", "#f0ccdb"],
}

// Only petals bleed. Paper grain changes opacity without displacing thin stems.
const wet = `<linearGradient id="stemWash" gradientUnits="userSpaceOnUse" x2="0" y2="500">
<stop stop-color="#916632" stop-opacity=".73"/>
<stop offset=".46" stop-color="#c99553" stop-opacity=".58"/>
<stop offset="1" stop-color="#845636" stop-opacity=".76"/>
</linearGradient>
<filter id="petals" color-interpolation-filters="sRGB">
<feTurbulence baseFrequency=".053" numOctaves="4" seed="19" type="fractalNoise" result="water"/>
<feDisplacementMap in="SourceGraphic" in2="water" scale="3.4" xChannelSelector="R" yChannelSelector="G" result="edge"/>
<feTurbulence type="fractalNoise" baseFrequency=".48" numOctaves="3" seed="3" result="tooth"/>
<feDisplacementMap in="edge" in2="tooth" scale=".94" xChannelSelector="R" yChannelSelector="G" result="bleed"/>
</filter>
<filter id="wet" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".48" numOctaves="3" seed="3" result="tooth"/>
<feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .39 0 0 0 .74" result="grain"/>
<feComposite in="SourceGraphic" in2="grain" operator="in"/>
</filter>`

const definitions = new Map()
function define(id, markup) {
  if (!definitions.has(id)) definitions.set(id, markup)
}
function wash(name) {
  const [throat, shade, tint, light] = pigments[name]
  define(
    name,
    `<radialGradient id="${name}" cx=".48" cy=".98" r=".993">
<stop stop-color="${throat}"/><stop offset=".23" stop-color="${shade}" stop-opacity=".87"/>
<stop offset=".63" stop-color="${tint}" stop-opacity=".47"/><stop offset=".95" stop-color="${light}" stop-opacity=".22"/>
<stop offset="1" stop-color="${tint}" stop-opacity=".52"/></radialGradient>
<linearGradient id="${name}-fold" x1="0" y1=".68" x2=".96" y2=".3">
<stop stop-color="${shade}" stop-opacity=".57"/><stop offset=".33" stop-color="${tint}" stop-opacity=".1"/>
<stop offset=".6" stop-color="${light}" stop-opacity=".76"/><stop offset="1" stop-color="${shade}" stop-opacity=".55"/></linearGradient>
<radialGradient id="${name}-pool"><stop stop-color="${shade}" stop-opacity=".65"/>
<stop offset=".83" stop-color="${tint}" stop-opacity=".24"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></radialGradient>`,
  )
  return pigment(name)
}

// The silhouettes have different folds, lips and edges. Their bases overlap
// beneath the stamens. The second wash ends short of the rim in places.
const shapes = [
  "M0 3C-23-7-69-47-56-72C-53-79-56-86-44-90C-34-93-28-104-11-101C7-97 7-105 22-102C35-99 35-91 46-89C68-84 55-48 42-33Q26-13 0 3Z",
  "M0 3C-10-6-39-26-48-59C-56-85-42-83-34-92C-22-109-10-94 2-98C18-106 36-99 41-88C47-72 60-74 50-51Q39-20 0 3Z",
  "M0 3C-38-10-55-32-58-58C-62-80-48-76-43-90Q-39-100-21-98C-9-94 1-105 9-103C17-102 14-96 28-95C52-94 49-77 54-66C65-42 19-5 0 3Z",
  "M0 2C-12-10-51-42-48-66C-50-80-44-97-30-97L-18-94Q-9-104 0-100L12-95Q32-102 39-92C72-60 36-22 0 2Z",
  "M0 4C-15-6-64-51-45-74C-37-84-39-83-34-94C-22-107-6-91 8-98C37-110 39-89 45-77C61-47 37-20 0 4Z",
  // The pointed sepals of a clematis wrap around a lighter central rib.
  "M0 3C-19-9-49-41-38-67C-30-88-11-89-4-109C9-94 33-90 40-64C47-39 24-13 0 3Z",
]
function petal(shape, color, detail) {
  const id = `p${shape}-${color}${detail ? "-silk" : ""}`
  if (!definitions.has(id)) {
    const d = shapes[shape],
      [dark, mid, , light] = pigments[color]
    const body =
      paint(d, wash(color)) +
      place(0, 0, 2, 0.97, 0.94, paint(d, pigment(color + "-fold"), 0.74)) +
      place(0, 0, -2, 0.85, 0.81, paint(d, wash(color), 0.49)) +
      paint("M0 0Q-46-42-38-77C-31-47-18-55-13-38Q-10-19 0 0", mid, 0.14) +
      paint("M0 0C14-26 33-45 30-69Q15-43 15-40Q11-17 0 0", dark, 0.13) +
      paint(
        "M-1 2Q-25-12-40-49C-27-42-17-47-10-39S-4-21 10-31Q34-30 38-51Q28-15-1 2",
        pigment(color + "-pool"),
        0.8,
      ) +
      paint("M0 0C-14-11-21-27-22-37Q-12-16-7-33T4-41Q0-14 23-44C15-19 23-27 0 0", dark, 0.18) +
      paint("M0 0Q-47-28-41-77Q-39-46-12-30Q-32-41 0 0", mid, 0.25) +
      dot(-18, -52, 32, pigment(color + "-pool"), 0.76) +
      paint(
        "M-32-48C-29-68-8-53 0-57S12-64 18-72Q22-77 32-68C41-55 9-50 7-39S-22-22-32-48",
        pigment(color + "-pool"),
        0.58,
      ) +
      ink("M-38-78Q-35-88-23-89M44-67Q48-50 28-32", mid, 0.78, 0.27) +
      dot(13, -70, 23, pigment(color + "-pool"), 0.55) +
      ink(d, mid, 0.63, 0.31) +
      ink("M-7-11Q-26-36-21-59M3-15Q25-40 22-67", dark, 0.56, 0.46) +
      ink("M-4-18Q-14-55-7-77M3-11Q10-27 15-35", light, 0.74, 0.55) +
      (detail
        ? repeat(10, (i) => {
            const x = between(-32, 32),
              y = between(-79, -24)
            return ink(
              `M0 0Q${point(x * 0.85 + between(-7, 7), y * 0.54)} ${point(x, y)}`,
              i % 3 ? mid : "#fff",
              between(0.24, 0.82),
              between(0.1, 0.47),
            )
          }) +
          repeat(17, () =>
            dot(between(-18, 18), between(-48, -19), between(0.2, 1.3), mid, between(0.06, 0.23)),
          )
        : "")
    define(id, group(`id="${id}"`, body))
  }
  return `<use href="#${id}"/>`
}

// Bleed pigment into a transparent edge instead of outlining the receptacle.
function pool(id, light, middle, shadow) {
  define(
    id,
    `<radialGradient id="${id}" cx=".48" cy=".48" fx=".39" fy=".32" r=".5">
<stop stop-color="${light}"/><stop offset=".42" stop-color="${middle}" stop-opacity=".94"/>
<stop offset=".68" stop-color="${shadow}" stop-opacity=".77"/>
<stop offset=".86" stop-color="${shadow}" stop-opacity=".32"/>
<stop offset="1" stop-color="${shadow}" stop-opacity="0"/></radialGradient>`,
  )
  return pigment(id)
}

function heart(dark, compact) {
  const pollen = dark ? "#764446" : "#ca7634"
  const depth = pool("depth", "#140f24", "#301736", "#45183a")
  const glaze = dark
    ? pool("mulberry", "#db9182", "#7f3646", "#401837")
    : pool("saffron", "#ffedac", "#f7ae42", "#933c23")
  const bud = dark ? "umber" : "ochre"
  const pollenWash = dark
    ? pool("russetPollen", "#ffdab1", "#cc794f", "#953f40")
    : pool("amberPollen", "#fff2b9", "#efac48", "#bc552a")
  define(
    bud,
    group(
      `id="${bud}"`,
      dot(0, -0.5, 2.2, pollenWash, 0.46) +
        paint("M-.7 1C-2 .4-1.2-1.6-.2-1.9S1.5-1.1 1.3-.3Q.8 1.4-.7 1", pollen, 0.49) +
        paint("M-1.3-.3Q-.1-2.6 1.2-1Q.4-.9.1-.1Z", dark ? "#ffd2a1" : "#ffda83", 0.59) +
        ink("M-.9-.7l.65-.65", "#fffbe5", 0.42, 0.62),
    ),
  )
  const count = compact ? 17 : 48
  const rays = repeat(count, (i) => {
    const angle = (i * 360) / count + between(-7, 7)
    const y = dark ? between(-25, -12) : between(-35, -13)
    const x = between(-5, 5)
    const width = between(0.21, 0.53)
    const size = between(0.47, 1.08)
    const filament = i % 4 ? (dark ? "#e5a178" : "#ecab55") : "#ffe1a3"
    return place(
      0,
      0,
      angle,
      1,
      1,
      ink(`M-1 -5Q${point(x * 2, y * 0.72)} ${point(x, y)}`, filament, width, 0.73) +
        place(x, y, x * 17, size * (0.73 + 0.21 * Math.sin(i)), size, `<use href="#${bud}"/>`),
    )
  })
  const flecks = repeat(compact ? 15 : 60, (i) => {
    const r = Math.sqrt(i / (compact ? 15 : 60)) * 9.5
    const a = i * 2.4 + 0.35 * Math.sin(i)
    const size = between(0.19, 0.93)
    const tone = i % 3 ? "#562037" : "#fff1af"
    return place(
      r * Math.sin(a),
      r * Math.cos(a) - 1,
      i * 104,
      size,
      size,
      paint("M-1 .5Q-1-1.4.7-.65Q1.4.9-1 .5", tone, between(0.26, 0.72)),
    )
  })
  return (
    dot(0, 0, 29, depth, 0.66) +
    dot(1, 2, 19, depth, 0.89) +
    rays +
    dot(0, 0, 13, depth, 0.84) +
    dot(0, -1, 13, glaze, 0.95) +
    paint("M-9-3Q-9-9-4-9C-1-9 2-12 7-6Q12-2 7 3L4 6Q-2 8-6 5Q-10 2-9-3Z", glaze, 0.62) +
    flecks
  )
}

function peonyHeart() {
  const lake = pool("lake", "#611030", "#952a4b", "#de6474")
  const lip = pool("lip", "#ffedc3", "#ffc7b4", "#dd6778")
  const folds = [
    "M-26 4C-29-12-18-17-8-21Q-1-26 7-22Q20-23 23-12C11-19 3-10-4-8Q-19-5-15 12Q-23 14-26 4Z",
    "M-23 11C-27-12-5-20 4-17Q18-19 23-8C5-12-6 0-11 9Q-17 15-23 11Z",
    "M-27 3Q-27-12-9-13C1-16 9-26 23-9Q4-12-8 3Q-22 13-27 3Z",
  ]
  return (
    dot(0, 0, 36, lake, 0.67) +
    repeat(11, (i) => {
      const size = 1.15 * 0.83 ** i
      const curl = folds[i % 3]
      return place(
        2 * Math.sin(i),
        Math.cos(i * 0.8),
        136 * i + 26 * Math.sin(i),
        size,
        size,
        paint(curl, i % 2 ? "#9c3059" : "#da7883", 0.52) +
          paint(curl, pigment("rose-fold"), 0.73) +
          dot(-8, -6, 15, lake, 0.38) +
          paint(curl, lip, 0.51) +
          paint("M-19-9Q-7-21 14-16Q5-15-4-11Q-13-12-19-9", lip, 0.43),
      )
    })
  )
}

function flower(x, y, radius, angle, kind, detail = true) {
  const id = kind + (detail ? "-large" : "")
  if (!definitions.has(id)) {
    let body = ""
    function ring(count, size, phase, colors, width, profile) {
      body += repeat(count, (i) => {
        const tilt = phase + (i * 360) / count + between(-7, 7)
        const shape = profile ?? Math.floor(between(0, 3))
        return place(
          0,
          0,
          tilt,
          size * width * between(0.92, 1.1),
          size * between(0.86, 1.04),
          petal(shape, colors[i % colors.length], detail),
        )
      })
    }
    if (kind === "anemona") {
      ring(5, 1, -11, ["indigo", "iris", "indigo"], 1.04)
      ring(3, 0.78, 38, ["indigo", "iris", "indigo"], 1.21)
    } else if (kind === "amapola") {
      ring(4, 1, 21, ["coral", "peach", "coral"], 1.32, 3)
      ring(3, .79, -22, ["coral", "rose", "coral"], 1.32, 2)
    } else if (kind === "azahar") {
      ring(5, 1, -8, ["ivory", "porcelain", "ivory"], .82, 0)
    } else if (kind === "nomeolvides") {
      ring(5, .99, 0, ["cielo", "indigo", "cielo"], 1.07, 1)
    } else if (kind === "cosmos") {
      ring(8, 0.98, 24, ["rose", "peach", "rose"], 0.57, 3)
    } else if (kind === "peonia") {
      ring(7, 1, 6, ["peach", "rose", "rose"], 1.13)
      ring(6, 0.8, 36, ["rose", "peach"], 1.22, 4)
      ring(5, 0.57, -7, ["rose", "plum", "rose"], 1.2)
      ring(4, 0.41, 18, ["rose"], 1.55, 4)
    } else if (kind === "clematide") {
      ring(6, 1, 6, ["iris", "indigo", "iris"], 1.04, 5)
    } else if (kind === "malva") {
      ring(5, 1, 10, ["iris", "plum", "iris"], 0.92, 4)
    }
    // Keep petals on a circular envelope without scaling the painted centre.
    // A smaller radius lets the indigo tips clear the top edge of the corner.
    const spread = kind === "anemona" ? 0.87 : 0.945
    body = group(`transform="scale(${spread})" filter="url(#petals)"`, body)
    const scale = kind === "cosmos" ? 0.76 : 1
    if (kind === "nomeolvides") {
      const throat = pool("garganta", "#ffe895", "#f4ba4c", "#fffcdf")
      body += dot(0, 0, 33, throat)
      body += repeat(5, i => place(0, 0, 36 + i * 72, 1, 1,
        paint("M0-6C-14-9-8-23 0-21Q15-15 0-6", "#ffd358", .91)))
      body += dot(0, 0, 7.5, "#996139", .87)
    } else body +=
      kind === "peonia"
        ? group(`filter="url(#petals)"`, peonyHeart())
        : place(0, 0, 0, scale, scale, heart(!["anemona", "clematide", "azahar"].includes(kind), !detail))
    define(id, group(`id="${id}"`, body))
  }
  return blossom(kind, x, y, place(x, y, angle, radius / 100, radius / 100, `<use href="#${id}"/>`))
}

// The print and its animation share one set of coordinates. Keep the parent
// curve and the parameter t, not just the initial position of an attachment.
const models = {}
const atlas = new Map()
const paints = new Map()
const anchors = new Map()
let model
let foreground

function attachment(x, y, kind, artwork, angle = 0, sx = 1, sy = 1) {
  const anchor = anchors.get(point(x, y))
  if (!anchor) throw new Error(`Sin unión: ${kind} en ${point(x, y)}`)
  if (!atlas.has(kind)) {
    atlas.set(kind, { index: atlas.size, artwork })
    for (const def of layerDefinitions(artwork)) paints.set(def.match(/id="([^"]+)"/)[1], def)
  }
  const index = model.pieces.length
  model.pieces.push([...anchor, atlas.get(kind).index, n(angle), n(sx), n(sy)])
  return place(x, y, angle, sx, sy, artwork).replace("<g ", `<g data-piece="${index}" `)
}

function fix(art) {
  foreground.push(art)
  return art
}

function leaf(x, y, angle, length, width, color) {
  const id = "leaf-" + color
  if (!definitions.has(id)) {
    const [dark, mid, , light] = pigments[color]
    const outline = "M0 0C-9-23-38-33-20-66Q-10-82-12-100C-5-91 23-74 23-49C23-27 4-22 0 0Z"
    define(
      id,
      group(
        `id="${id}"`,
        paint(outline, wash(color), 0.95) +
          paint(outline, pigment(color + "-fold"), 0.84) +
          paint("M0 0Q7-43-11-98Q45-57 8-24Z", mid, 0.28) +
          dot(-5, -55, 24, pigment(color + "-pool")) +
          ink("M0 0C-1-27 6-35-10-91", dark, 1.4, 0.58) +
          ink("M0-11Q0-32-16-47M0-33Q9-39 16-57M-4-59L-15-69", light, 1.15, 0.68),
      ),
    )
  }
  return attachment(x, y, id, `<use href="#${id}"/>`, angle, width / 48, length / 100)
}

// All offshoots use the same quadratic as their stem, including its tangent.
const joints = new Set()
function blossom(kind, x, y, markup) {
  if (!joints.has(point(x, y))) throw new Error(`Flor sin tallo: ${kind} en ${point(x, y)}`)
  const art = `\n<!-- Flor: ${kind}. Unión con el tallo en (${point(x, y)}). -->\n${markup}`
  if (kind === "bruma") return art
  const [index] = anchors.get(point(x, y))
  model.stems[index].bloom = kind
  return fix(art.replace("<g ", `<g data-bloom="${index}" `))
}

function stem([x, y], [cx, cy], [ex, ey], width, nodes = () => "") {
  const id = model.stems.length
  model.stems.push({
    curve: [x, y, cx, cy, ex, ey].map(n),
    width: n(width * .9),
    parent: anchors.get(point(x, y)),
  })
  anchors.set(point(ex, ey), [id, 1])
  joints.add(point(ex, ey))
  const line = `M${point(x, y)}Q${point(cx, cy)} ${point(ex, ey)}`
  function at(t) {
    const s = 1 - t
    const dx = s * (cx - x) + t * (ex - cx),
      dy = s * (cy - y) + t * (ey - cy)
    const pos = [
      s * s * x + 2 * s * t * cx + t * t * ex,
      s * s * y + 2 * s * t * cy + t * t * ey,
      (Math.atan2(dx, -dy) * 180) / Math.PI,
    ]
    anchors.set(point(...pos), [id, t])
    return pos
  }
  const path = ink(line, pigment("stemWash"), width * 0.9, 1)
  return path.replace("<path ", `<path data-stem="${id}" `) + nodes(at)
}

const narrow = .29
function spray(start, control, end, count, size, colors, ratio = .57) {
  return stem(
    start,
    control,
    end,
    Math.max(1.6, size * 0.034),
    (at) =>
      repeat(count, (i) => {
        const [x, y, a] = at(0.14 + (0.78 * i) / count)
        const side = i % 2 ? 1 : -1
        const length = size * between(0.83, 1.13) * (1 - (0.42 * i) / count)
        return leaf(
          x,
          y,
          a + side * between(29, 63),
          length,
          side * length * ratio,
          colors[i % colors.length],
        )
      }) + leaf(...at(1), size * 0.52, size * (ratio === narrow ? .14 : ratio === .57 ? .26 : .52 * ratio), colors[0]),
  )
}

function berries(start, control, end, color) {
  wash(color)
  function berry(x, y) {
    const r = between(4, 8)
    return attachment(x, y, "berry-" + color,
      dot(0, 0, 6, wash(color)) + dot(0, 0, 6, pigment(color + "-fold")) +
      dot(-1, -2, 1.92, "#fff7dc", .66), 0, r / 6, r / 6)
  }
  return `\n<!-- Vara de bayas desde (${point(...start)}). -->\n` + stem(
    start,
    control,
    end,
    1.55,
    (at) =>
      repeat(6, (i) => {
        const [x, y, a] = at(0.24 + i * 0.115)
        const angle = ((a + (i % 2 ? 44 : -41)) * Math.PI) / 180
        const dx = Math.sin(angle) * (42 - i * 4),
          dy = -Math.cos(angle) * (42 - i * 4)
        return stem([x, y], [x + dx * 0.4, y + dy * 0.73], [x + dx, y + dy], 1.32) + berry(x + dx, y + dy)
      }) + berry(...end),
  )
}

// Nodding campanulas are drawn from the calyx down to a fluted lip.
function bell(x, y, angle, size, color) {
  const id = "bell-" + color
  if (!definitions.has(id)) {
    const tube =
      "M0 0C-29 3-12 57-53 69Q-45 83-29 79Q-10 98 10 86C32 93 33 76 52 73C25 66 26 46 20 22Q15 0 0 0Z"
    const lobe = "M0 0C-13 6 4 69-31 79C-15 100 2 88 12 83Q26 89 32 78C10 59 22 12 0 0Z"
    const [deep, shade, tint, light] = pigments[color]
    define(
      id,
      group(
        `id="${id}"`,
        paint(tube, wash(color)) +
          paint(tube, pigment(color + "-fold")) +
          paint("M-50 70Q-3 45 51 73C33 80-27 92-50 70", deep, 0.63) +
          repeat(5, (i) => {
            const tip = [i * 6 - 14, 96 - Math.abs(2 - i) * 6]
            return ink("M0 49Q-1 87 " + point(...tip), "#b37b35", 1.6, 0.93) + dot(...tip, 2.5, "#e6aa44")
          }) +
          paint(lobe, tint, 0.76) +
          paint(lobe, wash(color)) +
          paint(lobe, pigment(color + "-fold")) +
          ink("M-43 72C-11 52-26 13-5 3M3 4C20 23 8 51 21 68", shade, 1.6, 0.52) +
          ink("M-23 80Q-7 92 9 82M-7 16C-14 26-5 44-20 63", light, 2.2, 0.78) +
          paint("M0-2Q-12 0-22 26L-6 12L-4 26L3 10L19 22Q12 1 0-2", wash("sage")) +
          ink("M-17 16Q-5-6 9 5", "#5b654f", 1.8, 0.7),
      ),
    )
  }
  return blossom("campánula", x, y, place(x, y, angle, size, size, `<use href="#${id}"/>`))
}

function flecks(x, y, spread) {
  return fix(repeat(16, (i) =>
    dot(
      x + between(-spread, spread),
      y + between(-spread, spread),
      between(0.7, 3.3),
      i % 4 ? "#bd792d" : "#804369",
      between(0.25, 0.82),
    ),
  ))
}

// Include only the pigments and shapes referenced by each export.
function layerDefinitions(body) {
  const used = new Set()
  function collect(markup) {
    for (const [, id] of markup.matchAll(/(?:href="#|url\(#)([^")]+)/g)) {
      if (used.has(id)) continue
      used.add(id)
      collect(definitions.get(id) ?? "")
    }
  }
  collect(body)
  return [...definitions]
    .filter(([key, value]) => used.has(key) || [...used].some((id) => value.includes(`id="${id}"`)))
    .map(([, value]) => value)
}

const styles = ["/* Generado por scripts/neni-watercolors.mjs. Láminas sin movimiento. */"]
function plate(file, title, width, height, draw) {
  seed = 1729
  definitions.clear()
  joints.clear()
  anchors.clear()
  foreground = []
  model = models[file] = { width, height, stems: [], pieces: [] }
  const parts = new Map()
  function layer(name, artwork) {
    parts.set(name, (parts.get(name) ?? "") + artwork)
    return artwork
  }
  const body = draw(layer)
  styles.push(`[data-plant="${file}"] { --ratio: ${width} / ${height}; --print: url("../acuarela/${file}.svg"); }`)

  // Separate layers remain available for print. The browser animates the
  // complete SVG in its original paint order, including every flower.
  if (foreground.length) {
    const fixed = foreground.join("")
    const name = file === "ramillete" ? "flores" : "fija"
    parts.set(name, fixed)
    if (parts.size === 1) {
      parts.set("rama", foreground.reduce((rest, art) => rest.replace(art, ""), body))
    }
  }
  function svg(art, defs, x, w, part = "composición completa") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${w} ${height}" stroke-linecap="round">
<title>${title}</title>
<!-- ${file} · ${part}. Editar en scripts/neni-watercolors.mjs. -->
<!-- Definiciones reutilizables. Los elementos use de abajo colocan cada pieza. -->
<defs>
${wet}
${defs.join("\n")}
</defs>
<!-- Dibujo. M inicia un tallo, Q define su curva y translate coloca cada pieza. -->
<g filter="url(#wet)">
${art}
</g></svg>\n`
  }
  writeFileSync(new URL(file + ".svg", output), svg(body, [...definitions.values()], 0, width))
  for (const [name, part] of parts) {
    // Leave space for stems that lean into the neighbouring quarter.
    const x = typeof name === "number" ? (name - 1) * 310 - 155 : 0
    const w = typeof name === "number" ? 620 : width
    writeFileSync(new URL(`${file}-${name}.svg`, layers), svg(part, layerDefinitions(part), x, w, `capa ${name}`))
  }
}

const silver = ["sage", "teal", "sage"]
const inkberry = ["indigo", "teal", "plum"]
const amber = ["honey", "sage", "honey"]

plate(
  "anemona",
  "Anémona índigo y hojas de oro",
  440,
  540,
  () =>
    stem(
      [222, 521],
      [178, 377],
      [235, 181],
      3.6,
      (at) =>
        spray(at(0.17), [143, 345], [68, 340], 5, 60, amber, narrow) +
        spray(at(0.31), [280, 343], [360, 311], 4, 68, amber, narrow) +
        berries([222, 521], [274, 405], [314, 377], "honey"),
    ) +
    flecks(337, 265, 67) +
    flecks(84, 284, 56) +
    flower(235, 181, 186, -12, "anemona"),
)

plate(
  "peonia",
  "Peonía de jardín y salvia",
  460,
  520,
  () =>
    stem(
      [193, 503],
      [273, 368],
      [217, 193],
      4,
      (at) =>
        spray(at(0.23), [156, 403], [57, 337], 5, 80, silver, narrow) +
        spray(at(0.16), [287, 329], [386, 331], 6, 76, silver, narrow),
    ) +
    flecks(356, 319, 70) +
    flower(217, 193, 188, 17, "peonia"),
)

plate(
  "cosmos",
  "Cosmos coral y bayas",
  380,
  480,
  () =>
    stem(
      [230, 465],
      [123, 338],
      [182, 159],
      3,
      (at) =>
        spray(at(0.21), [220, 303], [309, 253], 8, 70, silver, narrow) +
        berries([230, 465], [148, 310], [75, 277], "plum"),
    ) +
    flecks(133, 306, 63) +
    flower(182, 159, 155, 8, "cosmos"),
)

plate(
  "malvas",
  "Malvas lilas en rama",
  420,
  580,
  () =>
    stem(
      [230, 565],
      [130, 317],
      [262, 139],
      3.6,
      (at) =>
        spray(at(0.12), [82, 427], [71, 322], 5, 74, silver, narrow) +
        stem(at(0.25), [270, 310], [335, 308], 2.6) +
        bud(at(0.45), [130, 190], [99, 148], -26, "plum") +
        stem(at(0.31), [186, 330], [117, 272], 2.6) +
        spray(at(0.09), [337, 462], [363, 376], 6, 72, silver, narrow),
    ) +
    flecks(103, 170, 64) +
    flower(335, 308, 66, 23, "malva", false) +
    flower(117, 272, 100, -19, "malva") +
    flower(262, 139, 134, 12, "malva"),
)

function lace(start, control, end) {
  function floret(x, y) {
    const size = between(0.54, 1.12)
    const angle = between(0, 360)
    const art = repeat(5, (i) => place(0, 0, i * 72, 0.075, 0.098, petal(1, "iris", false))) +
      dot(0, 0, 2.8, "#88563c") + dot(-0.6, -0.8, 1.4, "#ffe6ad")
    return blossom("bruma", x, y, attachment(x, y, "bruma", art, angle, size, size))
  }
  return stem(
    start,
    control,
    end,
    1.6,
    (at) =>
      repeat(8, (i) => {
        const [x, y, a] = at(0.38 + 0.068 * i)
        const angle = ((a + (i % 2 ? -51 : 45)) * Math.PI) / 180
        const dx = Math.sin(angle) * (55 - i * 4),
          dy = -Math.cos(angle) * (55 - i * 4)
        return (
          stem(
            [x, y],
            [x + dx * 0.35, y + dy * 0.71],
            [x + dx, y + dy],
            1.2,
            (branch) =>
              stem(
                branch(0.56),
                [x + dx * 0.76, y + dy * 0.6],
                [x + dx + dy * 0.39, y + dy - dx * 0.39],
                1.13,
              ) + floret(x + dx + dy * 0.39, y + dy - dx * 0.39),
          ) + floret(x + dx, y + dy)
        )
      }) + floret(...end),
  )
}

plate(
  "bruma",
  "Bruma de flores y bayas",
  360,
  530,
  () =>
    stem(
      [194, 509],
      [115, 316],
      [147, 198],
      3.2,
      (at) =>
        spray(at(0.09), [24, 317], [72, 222], 8, 78, silver, narrow) +
        spray(at(0.14), [278, 366], [296, 265], 7, 77, silver, narrow) +
        berries([194, 509], [42, 240], [55, 90], "plum") +
        lace(at(0.33), [224, 231], [277, 132]) +
        lace(at(1), [156, 124], [189, 44]),
    ) + flecks(232, 182, 77),
)

plate(
  "campanulas",
  "Campánulas del bosque · margen vertical",
  340,
  620,
  () =>
    stem(
      [97, 601],
      [-4, 58],
      [141, 52],
      4,
      (at) =>
        stem([141, 52], [166, 52], [170, 80], 3) +
        stem(at(0.42), [248, 145], [262, 229], 3) +
        stem(at(0.34), [132, 196], [149, 295], 2.5) +
        spray(at(0.08), [179, 418], [269, 377], 6, 88, silver, narrow) +
        leaf(...at(0.2).slice(0, 2), -21, 138, -34, "teal") +
        leaf(...at(0.37).slice(0, 2), -18, 110, -27, "sage") +
        bud(at(0.055), [190, 517], [217, 468], 33, "iris"),
    ) +
    flecks(215, 299, 55) +
    bell(170, 80, -6, 1.05, "iris") +
    bell(262, 229, 4, 1.1, "indigo") +
    bell(149, 295, 14, 0.91, "iris"),
)

plate(
  "ramillete",
  "Ramillete de durazno · esquina inferior izquierda",
  620,
  450,
  (layer) =>
    layer("alto", spray([91, 350], [59, 222], [79, 66], 10, 84, silver, narrow)) +
    layer("bajo", spray([104, 353], [288, 409], [528, 315], 11, 90, silver)) +
    layer(
      "alto",
      spray([153, 370], [138, 210], [211, 116], 7, 71, amber, narrow) +
        berries([75, 289], [155, 158], [133, 114], "plum"),
    ) +
    layer(
      "bajo",
      berries([164, 324], [274, 220], [361, 206], "honey") +
        spray([198, 358], [334, 352], [438, 247], 6, 79, inkberry, narrow),
    ) +
    layer(
      "flores",
      flecks(239, 203, 58) +
        flecks(380, 320, 51) +
        stem([141, 357], [218, 330], [290, 337], 3) +
        stem([141, 357], [97, 286], [104, 202], 3.2) +
        stem([141, 357], [138, 337], [141, 319], 3.6) +
        flower(290, 337, 85, 19, "malva", false) +
        flower(104, 202, 70, 14, "cosmos", false) +
        flower(141, 319, 129, -12, "peonia"),
    ),
)

plate(
  "esquina",
  "Jardín violeta · esquina superior derecha",
  610,
  425,
  () =>
    spray([469, 99], [287, 41], [73, 89], 10, 71, silver, narrow) +
    spray([511, 71], [562, 243], [529, 368], 9, 74, silver) +
    berries([415, 61], [289, 148], [192, 122], "plum") +
    spray([485, 93], [448, 212], [324, 233], 5, 75, inkberry, narrow) +
    berries([463, 146], [400, 249], [461, 300], "honey") +
    flecks(298, 124, 61) +
    flecks(490, 283, 52) +
    stem([475, 92], [412, 115], [312, 84], 3) +
    stem([475, 92], [486, 182], [506, 224], 3) +
    stem([475, 92], [472, 105], [461, 125], 3.6) +
    flower(312, 84, 68, -14, "malva", false) +
    flower(506, 224, 78, 37, "cosmos", false) +
    flower(461, 125, 126, -14, "anemona"),
)

plate("pradera", "Pradera de flores · borde inferior", 1240, 305, (layer) => {
  let stems = "",
    blossoms = ""
  for (const [x, y, r, a, kind] of [
    [41, 182, 83, -26, "cosmos"],
    [172, 281, 108, 18, "anemona"],
    [272, 174, 56, 4, "malva"],
    [394, 238, 103, 9, "peonia"],
    [534, 256, 58, 13, "cosmos"],
    [652, 300, 79, -21, "malva"],
    [793, 224, 93, 33, "cosmos"],
    [936, 291, 84, 9, "peonia"],
    [1036, 168, 103, -15, "anemona"],
    [1142, 242, 60, -17, "malva"],
    [1224, 282, 78, 20, "cosmos"],
  ]) {
    const root = [x + 28, 319]
    const section = Math.floor(x / 310) + 1
    stems += layer(
      section,
      stem(root, [x - 17, y + 32], [x, y], 3) +
        spray(
          root,
          [x + 98, y + 47],
          [x + between(47, 125), y - between(48, 100)],
          7,
          76,
          x % 2 ? inkberry : silver,
          x % 3 === 0 ? narrow : .57,
        ) +
        berries(root, [x - 86, y + 27], [x - 58, y - 61], x % 2 ? "plum" : "honey"),
    )
    blossoms += layer(section, flower(x, y, r, a, kind, false))
  }
  return stems + blossoms
})


// Independent, bottom-anchored stems. Both bases are at (90, 308).
plate("sauce", "Sauce de plata", 180, 310, () =>
  spray([90, 308], [21, 173], [111, 40], 11, 85, silver, narrow),
)
plate("olivo", "Olivo azul", 180, 310, () =>
  spray([90, 308], [140, 138], [67, 48], 9, 73, ["teal", "sage", "indigo"]),
)

// An airy five-petal blossom with curled blades and a small saffron throat.
function jasmine(x, y, angle, size) {
  if (!definitions.has("jasmine")) {
    const blade = "M-4 3C-14-23-36-46-19-77Q-3-99 24-96C11-79 38-80 29-54Q24-26-4 3Z"
    const petals = repeat(5, i => place(0, 0, i * 72 + [0, 6, -3, 4, -5][i], 1, [1, .92, 1.06, .89, .97][i],
      paint(blade, wash("porcelain"), .96) +
      place(1, -2, 2, .86, .95, paint(blade, pigment("porcelain-fold"), .72)) +
      paint("M-4 0Q-35-63 12-89C-21-54 8-44-4 0", "#fffcee", .67) +
      paint("M-4 1C6-48 18-40 24-62Q17-22-4 1", "#aa515f", .21) +
      ink("M-3-1Q-2-55 22-68M-4-4Q-14-45-10-60", "#a56e5c", .9, .52),
    ))
    const pollen = repeat(17, i => {
      const a = 2.4 * i, r = 5 + i * 1.19
      const dx = Math.cos(a) * r, dy = Math.sin(a) * r
      return ink("M0 0L" + point(dx, dy), "#ac593a", 1.9, .77) +
        dot(dx, dy, i % 2 ? 3.7 : 2.9, i % 3 ? "#ae6131" : "#ffbd3f", .91) +
        dot(dx - 1, dy - 1, 1.26, "#fff0be")
    })
    define("jasmine", group('id="jasmine"', group('filter="url(#petals)"', petals) +
      dot(0, 0, 13, wash("honey")) + pollen))
  }
  return blossom("jazmín", x, y, place(x, y, angle, size / 100, size / 100, '<use href="#jasmine"/>'))
}

plate("jazmin", "Jazmín de la mañana", 480, 380, () => stem([42, 24], [172, 61], [293, 49], 3.8, at =>
    spray(at(.74), [366, 78], [428, 147], 8, 89, silver, narrow) +
    spray(at(.15), [66, 221], [147, 331], 10, 80, silver, narrow) +
    stem(at(.43), [185, 67], [175, 112], 3.1) +
    stem(at(.38), [106, 167], [192, 232], 3.2) +
    stem(at(.53), [232, 56], [306, 147], 2.5) +
    bud(at(.34), [252, 174], [218, 266], 182, "porcelain") +
    bud(at(.82), [366, 100], [375, 203], 158, "porcelain") +
    spray(at(.19), [125, 64], [82, 142], 4, 55, inkberry, narrow) +
    leaf(...at(1), 106, 30, "sage"),
  ) +
  flecks(301, 219, 82) +
  jasmine(192, 232, -15, 51) + jasmine(306, 147, 11, 64) + jasmine(175, 112, 35, 106),
)

// Folded bud. Its calyx meets the end of its own stalk.
function bud(start, control, [x, y], angle, color) {
  const cup = "M0 1C-14-5-18-20-5-39L0-49Q24-16 0 1Z"
  const stalk = stem(start, control, [x, y], 2.4)
  const art = paint(cup, wash(color)) + paint(cup, pigment(color + "-fold"), .76) +
    paint("M0 0Q9-25-2-44Q1-17-6-6Z", "#fff2d7", .48) +
    paint("M0 2Q-13-6-14-23Q-6-13 0-8L12-20Q8-4 0 2", wash("sage"), .96)
  return stalk + `\n<!-- Capullo en (${point(x, y)}). -->\n` + attachment(x, y, "bud-" + color, art, angle)
}

// The two arcs share a tangent at the turn. Each leaf starts on one of them.
function climber(file, title, palette, jasmineVine) {
  plate(file, title, 240, 1120, layer => {
    // Keep the same paint order in the print. The two buds share their
    // attachment with a leaf, even while the parent arc is bending.
    const ratio = jasmineVine ? narrow : .43
    const branches = []
    function sprig(name, art) {
      branches.push(layer(name, art))
      return ""
    }
    function trail(at, side, name, index, joint) {
      return repeat(13, i => {
        const t = i === index ? joint : (i + .8) / 14
        const [x, y, angle] = at(t)
        const flip = i % 2 === 0 ? side : -side
        const length = between(48, 81)
        const color = palette[i % palette.length]
        const blade = leaf(x, y, angle + flip * between(32, 67), length, flip * length * ratio * between(.91, 1.09), color)
        return i === index ? sprig(name, blade) : blade
      })
    }
    const lower = .36, upper = .26
    const lowerStem = stem([127, 1085], [-5, 839], [119, 567], 3.9, at =>
      trail(at, 1, "baja", 4, lower) + sprig("baja", bud(at(lower), [160, 840], [159, 773], 8, jasmineVine ? "porcelain" : "iris")) +
      stem(at(.24), [166, 940], [162, 891], 2.5) +
      (jasmineVine
        ? stem(at(.73), [157, 648], [160, 603], 2.4) + stem(at(.17), [82, 978], [100, 964], 2.1)
        : leaf(...at(.73).slice(0, 2), 56, 93, 41, "teal")) +
      spray(at(.15), [159, 1009], [182, 958], 4, 56, palette, ratio),
    )
    const upperStem = stem([119, 567], [243, 295], [110, 75], 3.5, at =>
      trail(at, -1, "alta", 3, upper) + sprig("alta", bud(at(upper), [69, 444], [58, 395], -25, jasmineVine ? "porcelain" : "iris")) +
      stem(at(.45), [70, 333], [75, 266], 2.3) +
      (jasmineVine
        ? stem(at(.76), [65, 179], [74, 139], 2.7) + stem(at(.56), [156, 268], [154, 329], 2)
        : leaf(...at(.76).slice(0, 2), -47, 73, -32, "sage")) +
      leaf(...at(1), 68, 68 * ratio, palette[0]),
    )
    const specks = flecks(113, 219, 80) + flecks(106, 704, 83)
    const blooms = jasmineVine
      ? jasmine(162, 891, 26, 68) + jasmine(160, 603, 16, 56) +
        jasmine(75, 266, -22, 68) + jasmine(74, 139, 12, 46) +
        jasmine(100, 964, 1, 34) + jasmine(154, 329, -3, 34)
      : flower(162, 891, 69, -5, "clematide", false) + flower(75, 266, 68, -12, "clematide", false)
    layer("baja", lowerStem)
    layer("alta", upperStem)
    return lowerStem + upperStem + specks + blooms + branches.join("")
  })
}

climber("enredadera", "Enredadera de jazmines", silver, true)
climber("clematide", "Clemátide violeta", ["teal", "sage", "indigo", "plum"], false)

plate("guirnalda", "Guirnalda de durazno y jazmín", 850, 228, () => {
  // Point symmetry about (425, 114). Reuse every taper, pigment and inclination.
  const firstLeaf = seed
  const left = spray([399, 117], [250, 28], [60, 147], 12, 82, silver, narrow)
  seed = firstLeaf
  const right = spray([451, 111], [600, 200], [790, 81], 12, 82, silver, narrow)
  return left + right +
  berries([427, 109], [227, 244], [125, 167], "honey") +
  berries([415, 128], [604, 5], [689, 54], "plum") +
  flecks(202, 110, 91) + flecks(639, 105, 94) +
  stem([418, 133], [367, 66], [308, 76], 2.6) +
  stem([418, 133], [476, 126], [545, 148], 2.6) +
  stem([418, 133], [421, 126], [419, 113], 3) +
  jasmine(308, 76, 13, 53) + jasmine(545, 148, -17, 58) +
  flower(419, 113, 112, 8, "peonia", false)
})

// A flowering citrus twig, painted from left to right. The buds and the
// five-petalled blossoms spring from different nodes of the same branch.
plate("azahar", "Azahar y capullos de miel", 670, 285, () =>
  stem([20, 200], [355, 195], [589, 76], 3.1, at =>
    spray(at(.13), [112, 136], [184, 92], 5, 68, silver, .42) +
    spray(at(.22), [235, 226], [330, 209], 5, 72, silver, .42) +
    spray(at(.55), [380, 55], [460, 38], 5, 72, silver, .42) +
    spray(at(.72), [552, 179], [617, 123], 5, 67, silver, .42) +
    bud(at(.23), [189, 118], [226, 98], 26, "porcelain") +
    bud(at(.9), [550, 71], [550, 59], -18, "porcelain") +
    stem(at(.32), [275, 137], [306, 106], 2.3) +
    stem(at(.51), [394, 203], [418, 182], 2.1) +
    stem(at(.71), [469, 85], [489, 98], 2.4) +
    leaf(...at(1), 64, 27, "sage"),
  ) +
  flecks(243, 122, 76) +
  flower(418, 182, 58, 27, "azahar", false) +
  flower(489, 98, 46, -8, "azahar", false) +
  flower(306, 106, 93, 12, "azahar"),
)

// Papery vermilion cups, one open and one nodding on its own wiry stem.
plate("amapolas", "Amapolas de coral", 410, 560, () =>
  stem([227, 543], [250, 358], [143, 147], 3, at =>
    spray(at(.11), [114, 460], [79, 305], 7, 84, silver, .24) +
    bud(at(.39), [347, 43], [319, 91], 163, "coral") +
    leaf(...at(.2).slice(0, 2), 29, 122, 28, "teal"),
  ) +
  stem([252, 541], [229, 390], [300, 260], 2.6, at =>
    spray(at(.16), [333, 429], [366, 352], 5, 69, silver, .24) +
    leaf(...at(.47).slice(0, 2), -40, 85, -21, "sage"),
  ) +
  flecks(255, 191, 102) +
  flower(300, 260, 95, 29, "amapola", false) +
  flower(143, 147, 134, -11, "amapola"),
)

// A wisteria raceme tapers from open winged flowers to closed tips. Each
// floret rides its own point along the flexible spine, like the lace sprays.
function raceme(start, control, tip, count, size) {
  const note = `\n<!-- Racimo: glicina. ${count} flores sobre el eje que termina en (${point(...tip)}). -->\n`
  return note + stem(start, control, tip, 1.85, at => repeat(count, i => {
    const t = .14 + .86 * i / (count - 1)
    const [x, y, tangent] = at(t)
    const side = i % 2 ? 1 : -1
    const scale = size * (1.28 - .79 * t) * between(.87, 1.12)
    const color = ["iris", "lilac", "indigo", "lilac"][i % 4]
    const key = "raceme-" + color
    if (!definitions.has(key)) {
      const wing = "M0 0C9-4 20-8 28 3C33 14 24 25 10 23Q-4 16 0 0"
      const keel = "M0 0C3 13 24 11 14 32C-4 30-5 11 0 0"
      define(key, group(`id="${key}"`,
        paint(wing, wash(color), .94) + paint(wing, pigment(color + "-fold"), .72) +
        paint(keel, wash(color)) + paint(keel, pigment(color + "-pool"), .69) +
        paint("M0 0Q20-4 25 9Q18 4 9 11Z", "#fff5ea", .43) +
        ink("M2 2Q16 17 12 31", "#fff9ed", 1.32, .67) +
        dot(9, 10, 2.4, "#ebae51", .83)))
    }
    return attachment(x, y, key, `<use href="#${key}"/>`, tangent - 180 + side * between(-22, 30),
      side * scale * (1.4 - .9 * t), scale)
  }))
}

plate("glicina", "Glicina al atardecer", 576, 456, () =>
  stem([562, 12], [338, 106], [43, 76], 4.2, at =>
    spray(at(.11), [463, 116], [508, 262], 9, 82, silver, .36) +
    spray(at(.39), [277, 25], [171, 34], 7, 65, silver, .36) +
    spray(at(.57), [130, 115], [81, 217], 6, 63, silver, .36) +
    leaf(...at(1), 36, 13, "teal") +
    raceme(at(.76), [146, 126], [161, 222], 12, 1.29) +
    raceme(at(.57), [274, 217], [218, 337], 17, 1.57) +
    raceme(at(.4), [321, 153], [356, 241], 13, 1.39) +
    raceme(at(.24), [488, 217], [412, 411], 23, 1.84),
  ) + flecks(313, 300, 92) + flecks(201, 136, 92),
)

// A curling forget-me-not spray, younger flowers and buds towards its tip.
plate("nomeolvides", "Nomeolvides de cielo y miel", 516, 278, () =>
  stem([11, 223], [163, 216], [303, 92], 3.4, at =>
    leaf(...at(.13).slice(0, 2), 43, 112, -35, "teal") +
    leaf(...at(.24).slice(0, 2), 115, 97, 29, "sage") +
    leaf(...at(.35).slice(0, 2), -14, 100, -32, "sage") +
    stem(at(.43), [174, 156], [189, 96], 2.2) +
    stem(at(.51), [212, 159], [251, 183], 2.1) +
    stem(at(.69), [339, 157], [384, 132], 2.5, tip =>
      leaf(...tip(.43).slice(0, 2), 143, 107, 34, "teal") +
      leaf(...tip(.78).slice(0, 2), 120, 81, 26, "sage"),
    ) +
    stem(at(.84), [335, 33], [393, 53], 2.2, tip =>
      bud(tip(.76), [426, 35], [445, 59], 114, "iris") +
      bud(tip(.92), [438, 49], [435, 88], 140, "lilac"),
    ),
  ) +
  flecks(296, 139, 88) +
  flower(393, 53, 34, 15, "nomeolvides", false) +
  flower(384, 132, 45, -11, "nomeolvides", false) +
  flower(189, 96, 61, -13, "nomeolvides") +
  flower(251, 183, 64, 25, "nomeolvides") +
  flower(303, 92, 70, 7, "nomeolvides"),
)

writeFileSync(new URL("plantas.css", layers), styles.join("\n") + "\n")

// Keep the reusable sample sheet for illustration work. Live branches use
// the original curves directly, never a bitmap sampled from this sheet.
const columns = 4
const rows = Math.ceil(atlas.size / columns)
const tiles = [...atlas].map(([kind, { index, artwork }]) => {
  const base = kind.startsWith("leaf") || kind.startsWith("bud") ? 110 : 64
  return place((index % columns) * 128 + 64, Math.floor(index / columns) * 128 + base, 0, 1, 1, artwork)
})
writeFileSync(new URL("pigmentos.svg", layers),
  `<svg xmlns="http://www.w3.org/2000/svg" width="${columns * 256}" height="${rows * 256}" viewBox="0 0 ${columns * 128} ${rows * 128}">
<title>Muestras de follaje, capullos, florecillas y bayas</title>
<defs>
${wet}
${[...paints.values()].join("\n")}
</defs>
<!-- Dibujo. Celdas de 128 unidades para componer ramas en movimiento. -->
<g filter="url(#wet)">${tiles.join("")}</g>
</svg>\n`)
writeFileSync(new URL("ramas.json", layers), JSON.stringify({ tiles: [...atlas.keys()], models }) + "\n")
