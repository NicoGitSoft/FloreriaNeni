// Generate the seamless paper offline with Node + ImageMagick 7. The storefront
// only needs the committed WebP. No animated filters behind the SVG plants.
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

const output = fileURLToPath(new URL("../apps/storefront/public/images/botanical/papel.webp", import.meta.url))
const width = 1440
const height = 1800
const pixels = Buffer.alloc(width * height * 3)
let seed = 1477
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const lattice = Float32Array.from({ length: 65536 }, () => random() * 2 - 1)
const mix = (a, b, t) => a + (b - a) * t
const clamp = v => Math.max(0, Math.min(1, v))
const smooth = t => t * t * (3 - 2 * t)

// Rows wrap in each octave, including the distortion of the wet edges.
function noise(x, y, rows) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = smooth(x - i)
  const v = smooth(y - j)
  const a = (i + 131 * ((j % rows + rows) % rows)) & 65535
  const b = (i + 131 * (((j + 1) % rows + rows) % rows)) & 65535
  return mix(mix(lattice[a], lattice[(a + 1) & 65535], u),
    mix(lattice[b], lattice[(b + 1) & 65535], u), v)
}

function cloud(x, y, scale, offset) {
  let sum = 0
  let weight = .65
  for (let octave = 0; octave < 7; octave++) {
    sum += weight * noise(offset + x * scale * .8, y * scale, scale)
    scale *= 2
    weight *= .57
  }
  return sum
}

// Touching washes of rose, apricot, wisteria and sage. Each pigment has
// three translucent fronts and a fine tide line where the brush dried.
const washes = [
  [.03, .17, .44, .24,  2, 44, 36],
  [.34, .37, .47, .21,  0, 22, 40],
  [.96, .32, .49, .33, 39, 42,  4],
  [.84, .59, .49, .24,  4, 44, 29],
  [.10, .73, .51, .28, 36, 40,  2],
  [.47, .92, .43, .27,  2, 31, 32],
  [.99, .90, .32, .28, 37, 21, 23],
]
for (let j = 0; j < height; j++) {
  for (let i = 0; i < width; i++) {
    const x = i / width
    const y = j / height
    const u = x + .126 * cloud(x, y, 6, 91)
    const v = y + .094 * cloud(x, y, 7, 378)
    const fiber = cloud(u, v, 13, 741)
    const pigment = .57 + .23 * fiber
    const grain = 3.6 * (random() - .5) + 1.4 * fiber
    const color = [252 + grain, 248 + grain, 239 + grain]
    for (const [cx, cy, rx, ry, red, green, blue] of washes) {
      const dy = Math.abs(v - cy)
      const distance = ((u - cx) / rx) ** 2 + (Math.min(dy, 1 - dy) / ry) ** 2
      const wet = 1 - distance + .15 * fiber
      if (wet <= -.35) continue
      let amount = .48 * smooth(clamp((wet + .35) * .8))
      for (const border of [0, .34, .65]) {
        const edge = wet - border
        amount += .14 * smooth(clamp(edge * 18)) + .055 * clamp(1 - Math.abs(edge) * 28)
      }
      color[0] -= red * amount * pigment
      color[1] -= green * amount * pigment
      color[2] -= blue * amount * pigment
    }
    const offset = (i + j * width) * 3
    for (let c = 0; c < 3; c++) pixels[offset + c] = Math.round(color[c])
  }
}
const encoder = spawn("magick", ["-size", `${width}x${height}`, "-depth", "8", "rgb:-",
  "-quality", "89", output], { stdio: ["pipe", "inherit", "inherit"] })
encoder.on("close", code => { process.exitCode = code ?? 1 })
encoder.stdin.end(pixels)
