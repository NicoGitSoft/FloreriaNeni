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
function paintPetal([deep, tint, light], index) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 112
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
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

// Each petal is a tiny, once-painted surface. The browser interpolates the
// flight between samples. No screen-sized buffer or per-frame JS drawing.
function flight(height, phase, turns) {
  return Array.from({ length: 65 }, (_, i) => {
    const t = i / 64
    const wave = tau * turns * t + phase
    const x = 26 * Math.sin(wave) + 12 * Math.sin(wave * .59)
    const y = (height + 84) * t - 42 + 6 * Math.cos(wave)
    const angle = 115 * t + 28 * Math.sin(wave) + phase * 50
    const roll = .66 + .32 * Math.sin(wave * 1.7)
    return { transform: `translate3d(${x}px,${y}px,0) rotate(${angle}deg) scaleY(${roll})` }
  })
}

export function createWind(field, layers, count) {
  const petals = []
  const animations = []
  let playing = false
  let height = 0
  let gust

  for (let i = 0; i < count; i++) {
    const petal = paintPetal(colors[i % colors.length], i)
    if (!petal) continue
    const depth = random(.54, 1)
    const size = Math.round(depth * 35)
    petal.style.width = petal.style.height = size + "px"
    petal.style.left = ((i + random(.2, .8)) / count * 100) + "%"
    petal.style.opacity = String(depth * .37)
    field.append(petal)
    petals.push({ petal, depth, phase: random(0, tau), turns: random(2.4, 4.1) })
  }

  function resize() {
    const next = field.clientHeight
    if (!next || next === height) return
    height = next
    for (const anim of animations) anim.cancel()
    animations.length = 0
    petals.forEach(({ petal, depth, phase, turns }, i) => {
      const duration = 1000 * (height + 84) / (19 + 17 * depth)
      const stagger = ((i * .618 + .13) % 1)
      animations.push(petal.animate(flight(height, phase, turns), {
        duration, delay: -duration * stagger, iterations: Infinity,
      }))
    })
    layers.forEach((el, i) => {
      const bend = Number(el.dataset.bend)
      // A sheared stem displaces its tip while every point of the base stays put.
      // The same gust reaches successive stems slightly later.
      const meadow = count === 0
      const poses = meadow ? [0, .32, .19, .86, .63, -.21, -.55, -.32, -.46, 0]
        : [0, .45, .24, .92, .32, -.48, -.25, -.66, 0]
      const transform = meadow ? "skewX" : "rotate"
      animations.push(el.animate(poses.map(value => ({
        transform: `${transform}(${bend * value}deg)`, easing: "ease-in-out",
      })), {
        duration: meadow ? 12800 : 15200,
        delay: meadow ? -3750 + 650 * i : -2300 + 780 * i,
        iterations: Infinity,
      }))
    })
    if (!playing) animations.forEach(anim => anim.pause())
  }

  // One short, local gust per interaction, independent of pointer sample rate.
  function stir(event) {
    if (!playing || gust?.playState === "running" || !petals.length) return
    const rect = field.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const nearest = petals[Math.max(0, Math.min(petals.length - 1, Math.floor(x * petals.length)))]
    const push = event.movementX < 0 ? -16 : 16
    gust = nearest.petal.animate([
      { translate: "0px 0px" }, { translate: `${push}px -11px`, offset: .36 }, { translate: "0px 0px" },
    ], { duration: 1550, easing: "ease-in-out" })
  }

  function setActive(active) {
    if (active === playing) return
    playing = active
    if (active) resize()
    if (!active) gust?.cancel()
    for (const anim of animations) active ? anim.play() : anim.pause()
  }

  function dispose() {
    gust?.cancel()
    animations.forEach(anim => anim.cancel())
    field.replaceChildren()
  }

  return { resize, setActive, stir, dispose }
}
