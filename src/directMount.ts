import type { Manifold } from 'manifold-3d'
import type { FootStation, Numbers, Piece, V3 } from './model'
import { gradeField } from './model'
import type { Extra } from './mechanics'
import { directPair } from './panels'
import { directHook, ledge, pinWidth, slotDatum, type CadTools } from './directHook'

function socket(c: CadTools, x: number, y: number, end: number, fixed: boolean) {
  const opening = fixed ? 5.2 : 6.4
  return c.cut(
    c.box([11.2, 6.4, end - 6], [x - 5.6, y, 6]),
    c.box([opening, 9, 4.2], [x - opening / 2, y - 1, 8.35]),
  )
}

// Find the outside of the structural shell by approaching from the board.
// A short embedded patch joins each gusset to the first actual wall surface.
function shellContact(body: Manifold, x: number, y: number, maxDepth: number): V3 {
  for (const dx of [0, -5, 5, -12, 12, -20, 20, -30, 30, -40, 40])
    for (const dy of [0, -3, 3, -7, 7, -12, 12, -20, 20]) {
      const px = x + dx,
        py = y + dy
      const hit = body.rayCast([px, py, 0], [px, py, maxDepth + 1])[0]
      if (hit && hit.position[2] > 14 && hit.normal[2] < -0.15) return hit.position
    }
  // Wide trays and pivot frames can project across the socket band. Join
  // their underside from below, with the carrier on a lower slot row.
  const b = body.boundingBox()
  for (const dx of [0, -5, 5, -12, 12, -20, 20, -30, 30, -40, 40])
    for (const depth of [18, 22, 28, 36, 45, 56]) {
      const px = x + dx
      const hit = body.rayCast([px, b.min[1] - 1, depth], [px, b.max[1] + 1, depth])[0]
      if (hit && hit.normal[1] < -0.15) return hit.position
    }
  throw Error('V6 needs an accessible rear wall for both sockets. Change wall offset or placement.')
}

export function mountDirect(
  c: CadTools,
  p: Piece,
  h: Numbers,
  body: Manifold,
  anchor: V3,
  lowerBy: number,
) {
  const straight = p.kind === 'straight',
    length = p.shape.length
  const span = straight ? Math.max(40, Math.min(120, 40 * Math.floor((length - 12) / 40))) : 40
  const rise = straight
    ? Math.round(span * Math.tan(((p.shape.grade ?? gradeField.initial) * Math.PI) / 180))
    : 0
  const angle = -p.direction * Math.atan2(rise, span),
    cos = Math.cos(angle),
    sin = Math.sin(angle)
  const baseX = straight ? (p.direction * length * cos) / 2 : anchor[0]
  const targetY = straight ? -Math.abs(length * sin) / 2 : anchor[1]
  const pair = directPair(
    h,
    p.x + baseX,
    p.y + targetY + slotDatum - ledge - rise / 2 - (straight ? 2 : 0) - lowerBy,
    span,
  )
  const xs = pair.map((s) => s.x - p.x)
  const datum = pair[0].y - p.y - slotDatum
  const heights = p.direction === 1 ? [rise, 0] : [0, rise]
  const seats = heights.map((v) => datum + ledge + v)
  const midX = (xs[0] + xs[1]) / 2
  // Local Y=0 is the central rolling floor; the reference underside lies 2 mm lower.
  const floor = Math.max(1, h.thickness - 0.4)
  const midY = (seats[0] + seats[1]) / 2 + (Math.abs(Math.tan(angle)) * pinWidth) / 2 + floor / cos
  const map = (v: V3): V3 =>
    straight
      ? [
          midX + (v[0] - length / 2) * cos - v[1] * sin,
          midY + (v[0] - length / 2) * sin + v[1] * cos,
          v[2],
        ]
      : v
  let canonical: Manifold
  if (straight) {
    const center = p.shape.offset,
      width = h.marble + h.clearance,
      back = center - width / 2,
      front = center + width / 2
    if (back - h.thickness < 13)
      throw Error('Increase wall offset to leave room for the V6 socket and pins.')
    const lip = h.marble * 0.625,
      groove = h.marble / 8
    const profile = c.profile(
      [
        [back - h.thickness, -floor],
        [front + h.thickness, -floor],
        [front + h.thickness, lip - floor],
        [front, lip - floor],
        [front, groove],
        [center, 0],
        [back, groove],
        [back, lip - floor],
        [back - h.thickness, lip - floor],
      ],
      length,
      0,
    )
    const channel = c.move(c.keep(profile.rotate([0, -90, 0])), [length, 0, 0])
    canonical = c.union(
      channel,
      ...[-1, 1].map((s) => socket(c, length / 2 + (s * span) / 2, -floor, back, s === 1)),
    )
  } else {
    const maxDepth = body.boundingBox().max[2]
    const attachments = xs.flatMap((x, i) => {
      const [px, py, pz] = shellContact(body, x, anchor[1], maxDepth)
      const patch = c.keep(body.intersect(c.box([4, 3.8, 1.8], [px - 2, py - 1.9, pz - 0.6])))
      const root = c.box([9, 4, 1.8], [x - 4.5, seats[i] + 1, 13.4])
      return [socket(c, x, seats[i], 15.5, i === 0), c.keep(c.union(root, patch).hull())]
    })
    canonical = c.union(body, ...attachments)
  }
  const solid = straight
    ? c.move(c.keep(canonical.rotate([0, 0, (angle * 180) / Math.PI])), map([0, 0, 0]))
    : canonical
  const extras: Extra[] = []
  const stations: FootStation[] = pair.map((site, i) => {
    const height = heights[i]
    const raw = directHook(c, height, h.panel, h.hookFit)
    const loaded = directHook(c, height, h.panel, h.hookFit, 0.55)
    const at: V3 = [xs[i] + pinWidth / 2, datum, 0]
    extras.push({
      solid: c.move(c.keep(loaded.rotate([0, -90, 0])), at),
      printSolid: raw,
      wallHardware: true,
      componentKey: JSON.stringify(['direct-hook-v6', height, h.panel, h.hookFit]),
      label: 'V6 direct hook ' + height + ' mm',
    })
    return {
      height,
      fixed: straight ? i === 1 : i === 0,
      compact: false,
      pivot: [xs[i], seats[i], 10.45],
      slots: [[xs[i], site.y - p.y, 0]],
      base: { panel: site.panel.id, slots: [[site.x - site.panel.x, site.y - site.panel.y, 0]] },
    }
  })
  return { solid, printSolid: canonical, extras, stations, map, angle: (angle * 180) / Math.PI }
}
