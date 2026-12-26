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

// Petals are short, independent flights. The branches have their own solver.
export function createWind(field, touch) {
  let active = false
  let petals = []
  let flights = []
  const sky = []
  const count = touch ? 2 : 3
  const leaves = touch ? 5 : 9
  const lights = touch ? 6 : 10

  // Positions belong to the paper. Only animate the short local flight.
  function drift(direction) {
    if (!active) return
    if (!sky.length) {
      for (let i = 0; i < leaves + lights; i++) {
        const node = document.createElement("span")
        const spark = i >= leaves
        const inside = i % 4 === 2
        const edge = inside ? random(17, 43) : random(1.5, touch ? 5 : 10)
        const size = spark ? random(1.6, 2.9) : random(12, touch ? 19 : 25)
        const shape = spark ? (i % 3 ? "gleam" : "gleam silver") : ["petal", "leaf", "lilac", "sage"][i % 4]
        node.className = "drifting " + shape
        node.style.width = size + "px"
        node.style.left = (i % 2 ? edge : 100 - edge) + "%"
        node.style.top = (6 + (i * 37 % 69) + random(0, 7)) + "%"
        field.append(node)
        sky.push({ node, spark, inside })
      }
    }
    sky.forEach((item, i) => {
      if (item.flight?.playState === "running") return
      const { node, spark, inside } = item
      if (spark) {
        // A single glint per grain. Offset the crescendo as well as the start.
        const peak = .26 + .48 * ((i * .618) % 1)
        item.flight = node.animate([
          { opacity: 0, transform: "scale(.28)" },
          { opacity: random(.55, .85), transform: "scale(1)", offset: peak },
          { opacity: 0, transform: "scale(.36)" },
        ], {
          duration: random(3900, 7200), delay: (i - leaves) * 240 - random(600, 1200),
          easing: "ease-in-out",
        })
        return
      }
      const phase = random(0, tau)
      const sway = inside ? 24 : touch ? 7 : 16
      const fall = random(64, touch ? 108 : 138)
      const tilt = random(-85, 85)
      const frames = Array.from({ length: 17 }, (_, step) => {
        const t = step / 16
        const wave = phase + tau * t
        const dx = sway * (.68 * Math.sin(wave) + direction * (t - .5))
        const dy = fall * t + 5 * Math.cos(wave)
        const angle = tilt + direction * (92 * t + 18 * Math.cos(wave))
        return {
          transform: `translate(-50%, -50%) translate(${dx}px,${dy}px) rotate(${angle}deg) scaleY(${.74 + .25 * Math.sin(wave)})`,
          opacity: (inside ? .23 : .52) * Math.sin(Math.PI * t),
        }
      })
      item.flight = node.animate(frames, {
        duration: random(6100, 9900), delay: random(-2600, 950),
      })
    })
  }

  function setActive(next, direction) {
    if (next === active) return
    active = next
    if (active) drift(direction)
    else {
      sky.forEach(item => item.flight.cancel())
      flights.forEach(anim => anim.cancel())
      flights = []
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
        const size = Math.round(random(13, 22))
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
          opacity: .26 * Math.sin(t * Math.PI),
        }
      })
      return petal.animate(frames, { duration: random(3100, 4080), delay: i * 220 })
    })
  }

  function dispose() {
    if (!sky.length) return
    setActive(false)
    field.replaceChildren()
    petals = []
    sky.length = 0
  }
  return { setActive, stir, drift, dispose }
}
