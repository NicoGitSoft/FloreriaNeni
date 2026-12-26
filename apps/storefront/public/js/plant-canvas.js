import { createBranches, gustDuration } from "./branch-motion.js"

const folder = "/images/botanical/brisa/"
let resources

async function image(name) {
  const img = new Image()
  img.src = folder + name
  await img.decode()
  return img
}

async function prepare() {
  const [data, sheet] = await Promise.all([
    fetch(folder + "ramas.json").then(response => response.json()),
    image("pigmentos.svg"),
  ])
  // Rasterize the small samples once. Never recompute SVG turbulence in a frame.
  const atlas = document.createElement("canvas")
  atlas.width = sheet.naturalWidth
  atlas.height = sheet.naturalHeight
  atlas.getContext("2d").drawImage(sheet, 0, 0)
  return { ...data, atlas }
}

function draw(ctx, plant, width, height, atlas) {
  const { canvas } = ctx
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.save()
  ctx.scale(canvas.width / (width * 1.12), canvas.height / (height * 1.12))
  ctx.translate(.06 * width, .06 * height)
  for (const stem of plant.stems) {
    const [x, y, cx, cy, ex, ey] = stem.curve
    ctx.lineWidth = stem.width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(cx, cy, ex, ey)
    ctx.stroke()
  }
  for (const { tile, px, py, rotation, sx, sy, baseY } of plant.pieces) {
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(rotation)
    ctx.scale(sx, sy)
    // Sample the painted rectangle instead of compositing a mostly
    // transparent 256px tile for every berry, leaf and floret.
    const w = baseY === 64 ? 14 : 30
    const top = baseY === 64 ? 14 : 103
    const h = baseY === 64 ? 28 : 108
    ctx.drawImage(atlas, tile % 4 * 256 + (64 - w) * 2, Math.floor(tile / 4) * 256 + (baseY - top) * 2,
      w * 4, h * 2, -w, -top, w * 2, h)
    ctx.restore()
  }
  ctx.restore()
}

// Called only for visible plants. Keep the full static print until both
// the shared samples and the fixed flowers have decoded successfully.
export async function preparePlant(el) {
  resources ??= prepare()
  const { tiles, models, atlas } = await resources
  const model = models[el.dataset.plant]
  const { width, height } = model
  const plant = createBranches(model, tiles)
  const front = model.front && await image(model.front)
  const canvas = document.createElement("canvas")
  canvas.className = "wind-branches"
  const ctx = canvas.getContext("2d")
  const mirrored = el.closest(".right") || el.hasAttribute("data-mirror")
  const meadow = el.closest(".meadow-bed")
  const gusts = []
  let field
  let last = -Infinity

  function resize() {
    const size = el.clientWidth
    const limit = meadow ? 1152 : 1536
    const scale = Math.min(window.devicePixelRatio || 1, 2, limit / Math.max(size, el.clientHeight, 1))
    canvas.width = Math.max(1, Math.round(size * 1.12 * scale))
    canvas.height = Math.max(1, Math.round(el.clientHeight * 1.12 * scale))
    ctx.lineCap = "round"
    const wash = ctx.createLinearGradient(0, 0, 0, 500 * canvas.height / (1.12 * height))
    wash.addColorStop(0, "rgba(145,102,50,.68)")
    wash.addColorStop(.46, "rgba(201,149,83,.55)")
    wash.addColorStop(1, "rgba(132,86,54,.71)")
    ctx.strokeStyle = wash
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
    draw(ctx, plant, width, height, atlas)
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
    if (front) el.style.setProperty("--foreground", `url("${front.src}")`)
    el.append(canvas)
    el.classList.add("wind-live")
  }

  function dispose() {
    el.classList.remove("wind-live")
    canvas.remove()
    canvas.width = canvas.height = 0
  }
  return { mount, resize, render, stir, dispose }
}
