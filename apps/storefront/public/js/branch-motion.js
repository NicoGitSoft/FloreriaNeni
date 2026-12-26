// Units are SVG coordinates, seconds and radians. Branches are in parent-first
// order. A child's root always lies on its parent's *current* quadratic.
const rad = Math.PI / 180
export const gustDuration = 3

function sample(curve, t, axis) {
  const s = 1 - t
  return s * s * curve[axis] + 2 * s * t * curve[axis + 2] + t * t * curve[axis + 4]
}

function tangent([x, y, cx, cy, ex, ey], t) {
  return Math.atan2((cy - y) * (1 - t) + (ey - cy) * t, (cx - x) * (1 - t) + (ex - cx) * t)
}

// Smooth pressure, a weaker recoil, then a small tail. No random impulses
// between frames. The same gust crosses all the stems in screen order.
function pulse(t) {
  if (t <= 0 || t >= 2.1) return 0
  return Math.sin(t * Math.PI / 2.1) ** 2 *
    (1.75 * Math.sin(4.35 * t - .65) + .62) * Math.exp(-.82 * t)
}

function wind(part, now, gusts, field) {
  const { x, lag, period } = part
  let pressure = 0
  // Map every local sample into one shared strip, including reflected plants.
  const position = field ? field.left + x * field.width : x
  if (field) {
    const phase = now - 1.35 * position - lag
    pressure = (.44 * Math.sin(phase * 1.19) +
      .26 * Math.sin(phase * 1.87 + .8) + .12 * Math.sin(phase * 3.33 / period))
  }
  for (const gust of gusts) {
    const distance = gust.direction > 0 ? position : 1 - position
    const t = (now - gust.start - distance * .37 - lag) / period
    pressure += gust.direction * gust.strength * pulse(t)
  }
  return (field?.sign ?? 1) * Math.max(-1.15, Math.min(1.15, pressure))
}

export function createBranches(model, tiles) {
  const stems = model.stems.map(({ curve, width, parent, bloom }, i) => {
    const [x, y, cx, cy, ex, ey] = curve
    const length = Math.hypot(cx - x, cy - y) + Math.hypot(ex - cx, ey - cy)
    const reach = Math.hypot(ex - x, ey - y) || 1
    const ax = (ex - x) / reach, ay = (ey - y) / reach
    // Project drag across the stem. A small lift keeps horizontal sprays
    // responsive without stretching them apart like two opening arms.
    const along = ax - .48 * ay
    const flex = Math.min(1.35, Math.sqrt(length / 165) * 2.7 / (width + .45))
    const variation = Math.sin(i * 4.71 + cx * .086 + ey * .022)
    const reachLimit = Math.min(31, model.width * .052, length * .087)
    // A flower adds mass at the tip. Allow a small lean even on a short
    // pedicel, then let the heavier heads coast a little behind the foliage.
    const weight = !bloom ? 0 : bloom === "peonia" || bloom === "anemona" ? 1 : .58
    const travel = reachLimit * flex * (1 + variation * .14)
    const amplitude = bloom ? Math.max(3.8, travel * (1 - .29 * weight)) : travel
    return {
      base: curve, curve: curve.slice(), parent, bloom,
      x: ex / model.width,
      lag: .065 * weight + .05 * (1 + variation) + width * .013 + .073 * (1 - ey / model.height),
      period: .88 + width * .047 + .046 * variation + weight * .055,
      dx: amplitude * (1 - .96 * ax * along), dy: amplitude * (-.48 - .96 * ay * along),
    }
  })
  const pieces = model.pieces.map(([index, t, tile, degrees, sx, sy], i) => {
    const base = stems[index].base
    const type = tiles[tile]
    const leaf = type.startsWith("leaf-")
    const bud = type.startsWith("bud-")
    const variation = Math.sin(i * 3.81 + degrees)
    const angle = degrees * rad
    return {
      stem: stems[index], t, tile, angle, sx, sy,
      x: sample(base, t, 0) / model.width, rest: tangent(base, t),
      lag: .11 + variation * .058 + .064 * t + .085 * (1 - sample(base, t, 1) / model.height), period: .87 + variation * .07,
      flutter: (leaf ? .19 : bud ? .055 : 0) * (Math.cos(angle) - .48 * Math.sin(angle)),
    }
  })

  function pose(now, gusts, field) {
    for (const stem of stems) {
      const { curve, base, parent, dx, dy } = stem
      const force = wind(stem, now, gusts, field)
      if (parent) {
        const [index, t] = parent
        curve[0] = sample(stems[index].curve, t, 0)
        curve[1] = sample(stems[index].curve, t, 1)
      }
      for (let axis = 0; axis < 2; axis++) {
        const drag = force * (axis ? dy : dx)
        const offset = curve[axis] - base[axis]
        curve[axis + 2] = base[axis + 2] + offset + .25 * drag
        curve[axis + 4] = base[axis + 4] + offset + drag
      }
    }
    for (const piece of pieces) {
      const { stem, t } = piece
      piece.px = sample(stem.curve, t, 0)
      piece.py = sample(stem.curve, t, 1)
      const turn = tangent(stem.curve, t) - piece.rest
      piece.rotation = piece.angle + Math.atan2(Math.sin(turn), Math.cos(turn)) +
        piece.flutter * wind(piece, now, gusts, field)
    }
  }
  return { stems, pieces, pose }
}
