// Small, reusable watercolor studies. Paint the glazes once on the first gesture.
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

// Only the stems behind the meadow loop. Everything else finishes at rest.
export function createWind(field, layers, count) {
  let active = false
  let stems = []
  let petals = []
  let flights = []

  function setActive(next) {
    if (active === next) return
    active = next
    if (!active) {
      flights.forEach(anim => anim.cancel())
      flights = []
      stems.forEach(anim => anim.pause())
      return
    }
    if (!stems.length) {
      stems = Array.from(layers, (el, i) => {
        const bend = Number(el.dataset.bend)
        const poses = [0, .32, .19, .86, .63, -.21, -.55, -.32, -.46, 0]
        return el.animate(poses.map(value => ({
          transform: `skewX(${bend * value}deg)`, easing: "ease-in-out",
        })), { duration: 12800 + i * 350, delay: -3750 + 650 * i, iterations: Infinity })
      })
    } else {
      stems.forEach(anim => anim.play())
    }
  }

  function stir(x, y, direction) {
    if (!active || !count || flights.some(anim => anim.playState === "running")) return
    const box = field.getBoundingClientRect()
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return
    if (!petals.length) {
      for (let i = 0; i < count; i++) {
        const petal = paintPetal(colors[i], i)
        if (!petal) break
        const size = Math.round(random(17, 30))
        petal.style.width = petal.style.height = size + "px"
        petal.style.opacity = "0"
        field.append(petal)
        petals.push(petal)
      }
    }
    flights = petals.map((petal, i) => {
      const startX = x - box.left + random(-70, 70)
      const startY = y - box.top - random(36, 104)
      const drift = direction * random(48, 110)
      const phase = random(0, tau)
      const angle = random(-80, 80)
      const frames = Array.from({ length: 24 }, (_, step) => {
        const t = step / 23
        const wave = phase + t * tau
        const dx = startX + t * drift + 25 * Math.sin(wave)
        const dy = startY + t * 180 - 8 * Math.cos(wave)
        const spin = angle + 96 * t + 18 * Math.sin(wave)
        return {
          transform: `translate3d(${dx}px,${dy}px,0) rotate(${spin}deg) scaleY(${.72 + .27 * Math.cos(wave)})`,
          opacity: .34 * Math.sin(t * Math.PI),
        }
      })
      return petal.animate(frames, { duration: random(3100, 4080), delay: i * 220 })
    })
  }

  function dispose() {
    setActive(false)
    stems.forEach(anim => anim.cancel())
    stems = []
    field.replaceChildren()
    petals = []
  }
  return { setActive, stir, dispose }
}
