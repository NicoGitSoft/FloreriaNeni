// Small, reusable watercolor studies. Paint the glazes once at startup.
const colors = [
  ["#952942", "#e58089", "#fff0d3"],
  ["#b04436", "#ef9c70", "#ffe7bb"],
  ["#63325e", "#b07fac", "#efd7e6"],
  ["#7a2547", "#d96f94", "#ffdfd2"],
  ["#59427b", "#9f92ce", "#f6dce6"],
]
const petals = [
  "M-43 23C-31 6-39-22-15-38Q-8-45 4-36C15-43 35-37 39-22C52 11 8 23-43 23Z",
  "M-44 12C-26-6-25-43 6-37C18-33 20-25 33-22C52-15 42 11 27 18Q-7 40-44 12Z",
  "M-43 28Q-32-28-4-31C16-34 20-13 41-30Q43 3 15 15C-6 28-19 15-43 28Z",
]
let studies
function paintPetal([deep, tint, light], index) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 112
  const ctx = canvas.getContext("2d")
  ctx.translate(56, 56)
  const path = new Path2D(petals[index % petals.length])
  const wash = ctx.createLinearGradient(-36, 23, 21, -36)
  wash.addColorStop(0, deep)
  wash.addColorStop(.36, tint)
  wash.addColorStop(.78, light + "aa")
  wash.addColorStop(1, tint)
  ctx.fillStyle = wash
  ctx.fill(path)
  ctx.clip(path)
  ctx.globalAlpha = .5
  ctx.strokeStyle = deep
  ctx.lineWidth = 2
  ctx.stroke(path)
  // Pooled pigment at the base and a fold catching the light.
  const pool = ctx.createRadialGradient(-31, 12, 0, -31, 12, 52)
  pool.addColorStop(0, deep)
  pool.addColorStop(1, tint + "00")
  ctx.fillStyle = pool
  ctx.fillRect(-56, -56, 112, 112)
  ctx.fillStyle = light
  ctx.fill(new Path2D("M-40 21C-10 1 3 13 39-26Q26 8-40 21Z"))
  ctx.fillStyle = deep
  ctx.globalAlpha = .24
  ctx.fill(new Path2D("M-40 21Q-3 4 37-26C23-8 20 1-40 21Z"))
  return canvas
}

const random = (min, max) => min + Math.random() * (max - min)
const tau = Math.PI * 2
// Travel left to right with a slow gust and a shorter oscillation on its tail.
function air(t, x) {
  const phase = t - x * 1.25
  return .78 * Math.sin(phase * 1.16) + .36 * Math.sin(phase * 2.04 + .8) +
    .19 * Math.sin(phase * 3.17) * Math.cos(t * .56)
}

export function createWind(canvas, layers, count, touch) {
  const ctx = canvas.getContext("2d", { alpha: true })
  if (!ctx) return null
  let width = 0, height = 0, time = 0, gust = 0, pointer = null
  const branches = Array.from(layers, (el, i) => ({
    el, bend: Number(el.dataset.bend), delay: i * .18, angle: 0, speed: 0,
  }))
  const drops = Array.from({ length: count }, (_, i) => ({
    x: (i + Math.random()) / count, y: Math.random(),
    depth: random(.38, 1), phase: random(0, tau), spin: random(-.6, .6),
    frequency: random(1.2, 2.1), angle: random(0, tau), vx: 0, vy: 0,
    pigment: i % colors.length,
  }))

  function resize() {
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height) return
    width = box.width
    height = box.height
    const scale = Math.min(window.devicePixelRatio || 1, 1.65)
    canvas.width = Math.ceil(width * scale)
    canvas.height = Math.ceil(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }

  function stir(event) {
    const rect = canvas.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const impulse = event.type === "pointerdown" ? .95 : (event.movementX || 0) * .035
    gust = Math.max(-1.5, Math.min(1.5, gust + impulse))
    pointer = { x, y, strength: 1 }
  }

  function draw(seconds) {
    if (!width || !height) return
    studies ??= colors.map(paintPetal)
    const dt = Math.min(seconds, .04)
    time += dt
    gust *= Math.exp(-2.3 * dt)
    if (pointer) pointer.strength *= Math.exp(-3.6 * dt)

    // Damped springs pivot at the cut stems. Different stiffness and phase
    // keep the flowers, taller shoots and low foliage from moving in lockstep.
    for (const branch of branches) {
      const target = branch.bend * (air(time, branch.delay) + gust)
      const stiffness = 24 + Math.abs(branch.bend) * 4
      branch.speed += ((target - branch.angle) * stiffness - 7.5 * branch.speed) * dt
      branch.angle += branch.speed * dt
      branch.el.style.rotate = branch.angle.toFixed(3) + "deg"
    }

    ctx.clearRect(0, 0, width, height)
    for (const petal of drops) {
      const { phase, depth } = petal
      const wave = time * petal.frequency + phase
      const tilt = Math.sin(wave)
      const breeze = air(time, petal.x)
      const dx = pointer ? petal.x * width - pointer.x : 0
      const dy = pointer ? petal.y * height - pointer.y : 0
      const force = pointer ? pointer.strength * Math.max(0, 1 - Math.hypot(dx, dy) / 165) : 0
      const drift = (breeze * 47 + tilt * 30 + 8 + gust * 46) * depth + force * dx * 2
      const fall = (26 + depth * 31) * (.68 + .32 * tilt * tilt) - force * 118
      const drag = 1 - Math.exp(-3.8 * dt)
      petal.vx += (drift - petal.vx) * drag
      petal.vy += (fall - petal.vy) * drag
      petal.x += petal.vx * dt / width
      petal.y += petal.vy * dt / height
      petal.angle += dt * (petal.spin + .43 * breeze + force * 2)
      if (petal.y * height > height + 32) {
        petal.y = -32 / height
        petal.x = Math.random()
      }
      if (petal.x * width > width + 32) petal.x = -32 / width
      if (petal.x * width < -32) petal.x = 1 + 32 / width
      const size = (touch ? 35 : 46) * depth
      ctx.save()
      ctx.translate(petal.x * width, petal.y * height)
      ctx.rotate(petal.angle + .64 * tilt)
      // Project the curled petal as it rolls edge-on, with a lighter back.
      const roll = Math.cos(wave * .86)
      ctx.scale(1, .19 + .81 * Math.abs(roll))
      ctx.globalAlpha = (.19 + depth * .34) * (.88 + .12 * roll)
      ctx.drawImage(studies[petal.pigment], -size / 2, -size / 2, size, size)
      ctx.restore()
    }
  }

  function clear() {
    ctx.clearRect(0, 0, width, height)
    for (const branch of branches) branch.el.style.removeProperty("rotate")
  }
  return { draw, resize, stir, clear }
}
