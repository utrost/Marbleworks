import type { Manifold } from 'manifold-3d'
import type { Piece, V3 } from './model'
import type { tooling } from './mechanics'

type Tools = ReturnType<typeof tooling>

// Z increases away from the board. The element's rear bearing face is Z=0
// in this section. The 2 mm fork sits between the head and the element.
function button(c: Tools, x: number, y: number, z: number) {
  return c.union(c.tube(3.9, 1.5, [x, y, z - 4.6]), c.tube(2.4, 3.8, [x, y, z - 3.25]))
}

// Find the outside skin in the mounting band. Ribs end just inside the first
// solid hit from the board, including on tapered shells and curved troughs.
export function sideLand(
  c: Tools,
  p: Piece,
  body: Manifold,
  anchor: V3,
  span: number,
  moving: Manifold[],
  minDepth: number,
  thickness: number,
) {
  const b = body.boundingBox()
  if (p.kind === 'straight') {
    const z = b.min[2],
      y = 4,
      x = p.shape.length / 2
    return { x, y, z, features: [button(c, x - span / 2, y, z), button(c, x + span / 2, y, z)] }
  }
  const width = span + 14
  const y = Math.max(b.min[1] + 4, Math.min(b.max[1] - 4, anchor[1] + 4))
  let x = 0,
    z = -Infinity
  const halfWidth = Math.min(width / 2, (b.max[0] - b.min[0]) / 2)
  // Wide mouths and moving axles can project behind the mounting band. Look
  // along the same structural wall for a clear patch before requesting offset.
  for (const shift of [0, -span / 2, span / 2, -span, span]) {
    const cx = Math.max(b.min[0] + halfWidth, Math.min(b.max[0] - halfWidth, anchor[0] + shift))
    const band = c.box([width, 15, b.max[2] + 2], [cx - width / 2, y - 7, 0])
    const exterior = c.keep(body.intersect(band))
    if (exterior.isEmpty()) continue
    let cz = exterior.boundingBox().min[2] - 2 + Math.min(1, thickness * 0.45)
    for (const part of moving) {
      const near = c.keep(part.intersect(band))
      if (!near.isEmpty()) cz = Math.min(cz, near.boundingBox().min[2] - 2.3)
    }
    if (cz > z) {
      x = cx
      z = cz
    }
    if (z >= minDepth) break
  }
  if (!Number.isFinite(z)) throw Error('No rear surface at the side-grip height.')
  const backing = c.box([width, 12, 2], [x - width / 2, y - 7, z])
  const ribs: Manifold[] = []
  for (const side of [-1, 1]) {
    let hit: V3 | undefined
    for (const fraction of [0.85, 0.65, 0.45, 0.25, 0]) {
      for (const dy of [0, -2, 2, -4, 4]) {
        const px = x + (side * fraction * span) / 2,
          py = y + dy
        const hits = body.rayCast([px, py, 0], [px, py, b.max[2] + 2])
        if (hits.length && hits[0].normal[2] < -0.18) {
          hit = hits[0].position
          break
        }
      }
      if (hit) break
    }
    if (!hit)
      throw Error('No structural rear wall for both side grips. Adjust the element dimensions.')
    const [px, py, pz] = hit
    const contact = c.keep(body.intersect(c.box([5, 4, 1.8], [px - 2.5, py - 2, pz - 0.8])))
    if (contact.isEmpty()) throw Error('No contact at the rear reinforcement.')
    ribs.push(c.keep(c.union(c.box([6, 6, 1], [px - 3, py - 3, z + 1]), contact).hull()))
  }
  return {
    x,
    y,
    z,
    features: [backing, ...ribs, button(c, x - span / 2, y, z), button(c, x + span / 2, y, z)],
  }
}

// A removable cap slides down over the two cheeks. Front and rear guide lips
// keep it on the fork; the two outward-flexing legs catch in shallow notches.
export function sideKeeper(c: Tools) {
  const parts = [c.box([15.8, 2, 2.4], [-7.9, 4.2, -2.95]), c.box([5, 1.5, 2], [-2.5, 2.8, -2.75])]
  for (const s of [-1, 1]) {
    const leg = c.box([1.3, 9.3, 3.2], [s < 0 ? -7.9 : 6.6, -4.2, -3.45])
    const guide = c.box([1.9, 5, 0.6], [s < 0 ? -7.35 : 5.45, -1, -3.7])
    const front = c.move(guide, [0, 0, 3.02])
    const tip = c.move(c.keep(c.api.Manifold.cylinder(2, 0.65, 0.65, 12)), [s * 6.6, -3.55, -2.8])
    parts.push(leg, guide, front, tip)
  }
  return c.union(...parts)
}

// Coordinates are local to the base seat. The fixed jaw locates the button.
// The elongated second jaw supplies 0.9 mm of longitudinal assembly play.
export function sideFoot(
  c: Tools,
  socket: Manifold,
  x: number,
  y: number,
  z: number,
  fixed: boolean,
  fit: number,
) {
  const play = fixed ? 0 : 0.9
  const hole = c.tube(2.65, 4, [-play, 0, -3.5])
  const throat = c.union(
    c.keep(c.union(hole, c.move(hole, [2 * play, 0, 0])).hull()),
    c.box([5.3 + 2 * play, 5, 4], [-2.65 - play, 0, -3.5]),
  )
  const cheek = c.box([12.8, 11, 2.0], [-6.4, -7, -2.9])
  const notches = [-6.5, 5.8].map((dx) => c.box([0.7, 1.7, 3], [dx, -4.35, -3.15]))
  const jaw = c.cut(cheek, c.union(throat, ...notches))
  const pad = c.box([11, 2, 1.05], [-5.5, -6.8, -1.2])
  const face = c.move(c.union(jaw, pad), [x, y, z])
  const root = c.box([8, 5, 1.2], [-4, -8, 7.1 + fit])
  const toe = c.box([8, 2.4, 1.2], [x - 4, y - 7, z - 3.5])
  const arm = c.keep(c.union(root, toe).hull())
  // Keep the entire vertical insertion path behind the retaining head open.
  const relief = c.union(
    c.tube(4.2 + play, 1.9, [x, y, z - 4.8]),
    c.box([8.4 + 2 * play, 14, 1.9], [x - 4.2 - play, y, z - 4.8]),
  )
  return c.union(socket, face, c.cut(arm, relief))
}
