import type { Manifold } from 'manifold-3d'
import type { Extra, tooling } from './mechanics'
import { mazeLength, type Numbers, type Piece, type Port, type V3 } from './model'

export function racePart(c: ReturnType<typeof tooling>, p: Piece, h: Numbers) {
  const q = p.shape,
    d = h.marble,
    t = h.thickness,
    inner = d + h.clearance
  const gap = q.bearing,
    lanes = q.lanes,
    z = q.offset
  if (lanes < inner + t)
    throw Error('Increase lane spacing for the marble diameter and divider thickness.')
  const width = lanes + inner,
    half = width / 2
  const maze = p.kind === 'pegmaze'
  const length = maze ? mazeLength(q) : q.length
  const slope = maze ? Math.tan((q.slope * Math.PI) / 180) : q.fall / length
  const floor = (x: number) => -x * slope
  const bottom = maze ? Math.max(t, 5) : t
  const extras: Extra[] = []
  function strip(start: number, end: number, low: number, high: number, at: number, depth: number) {
    return c.profile(
      [
        [start, floor(start) + low],
        [end, floor(end) + low],
        [end, floor(end) + high],
        [start, floor(start) + high],
      ],
      depth,
      at,
    )
  }
  function upright(x: number, y: number, at: number, radius: number, height: number) {
    return c.move(
      c.keep(c.keep(c.api.Manifold.cylinder(height, radius, radius, 36)).rotate([-90, 0, 0])),
      [x, y, at],
    )
  }
  // Keep the two-lane port faces unchanged while opening space for branching routes.
  const pegPitch = maze ? inner + q.peg + 3 * t : 0
  const chamber = maze ? Math.max(half, 1.5 * pegPitch + q.peg / 2 + t) : half
  function deck(points: [number, number][], low: number, high: number) {
    // Extrude the plan footprint, then shear it onto the same plane as the race lanes.
    const prism = c.keep(c.api.Manifold.extrude([points], high - low))
    return c.keep(
      prism.warp((v) => {
        const along = v[0],
          across = v[1],
          up = v[2]
        v[1] = floor(along) + low + up
        v[2] = z - across
      }),
    )
  }
  function mazeDeck() {
    const lead = q.rowPitch / 2
    const edge: [number, number][] = [
      [0, half],
      [lead, chamber],
      [length - lead, chamber],
      [length, half],
    ]
    const opposite = (points: [number, number][]) =>
      points.map(([x, v]): [number, number] => [x, -v])
    const outer = edge.map(([x, v]): [number, number] => [x, v + t])
    const side = [...outer.slice().reverse(), ...edge]
    return [
      deck([...opposite(outer), ...outer.slice().reverse()], -bottom, 0),
      deck(side, -t, d * 0.83),
      deck(opposite(side).reverse(), -t, d * 0.83),
    ]
  }
  const walls = maze
    ? mazeDeck()
    : [
        strip(0, length, -bottom, 0, z - half - t, width + 2 * t),
        ...[z - half - t, z + half].map((at) => strip(0, length, -t, d * 0.83, at, t)),
      ]
  const cuts: Manifold[] = []
  const mid = length / 2
  const anchor: V3 = [mid, floor(mid) - bottom + t, z]
  let spawn: V3 = [0, 0, z]
  if (p.kind === 'gridgate') {
    const x = Math.min(length * 0.58, d * 2.4),
      y = floor(x),
      top = y + d + h.clearance + 4
    const finger = Math.max(3, t + 0.6),
      blade = inner * 0.6
    walls.push(strip(0, length, -t, d * 0.55, z - t / 2, t))
    walls.push(c.box([t, d + t, width + 2 * t], [0, -t, z - half - t]))
    for (const at of [z - half - t, z + half])
      walls.push(c.box([10, top - y + 6, t], [x - 5, y, at]))
    let guide = c.box([10, 5, width + 2 * t], [x - 5, top, z - half - t])
    const barY = top + 5 + gap
    const pieces = [
      c.box([finger, t + 1, lanes + blade], [x - finger / 2, barY, z - (lanes + blade) / 2]),
      c.box([finger, 6, 12], [x - finger / 2, barY + t, z - 6]),
    ]
    for (const side of [-1, 1]) {
      const at = z + (side * lanes) / 2
      guide = c.cut(
        guide,
        c.box(
          [finger + 2 * gap, 7, blade + 2 * gap],
          [x - finger / 2 - gap, top - 1, at - blade / 2 - gap],
        ),
      )
      pieces.push(c.box([finger, barY - y, blade], [x - finger / 2, y + 1, at - blade / 2]))
    }
    walls.push(guide)
    extras.push({
      label: 'Sliding starting gate',
      printFace: 'side',
      solid: c.union(...pieces),
      motion: { pivot: [x, y, z], axis: [0, 1, 0], initial: 0, slide: d + q.travel },
    })
    const sx = Math.max(t + d / 2 + 1, x - d / 2 - finger / 2 - 2)
    spawn = [sx, floor(sx), z]
  } else if (maze) {
    if (Math.hypot(q.rowPitch, pegPitch / 2) < inner + q.peg)
      throw Error('Increase row spacing to leave marble clearance between adjacent peg rows.')
    const stem = q.peg * 0.32
    for (let row = 0; row < q.rows; row++) {
      const x = (row + 1) * q.rowPitch
      const side = row % 2 === q.pattern ? -1 : 1
      const shift = (side * pegPitch) / 4
      const y = floor(x),
        seat = y + (slope * q.peg) / 2 + 0.12
      const depth = 3.4
      for (let col = -1; col <= 1; col++) {
        const at = z + shift + col * pegPitch
        cuts.push(upright(x, y - depth - gap, at, stem + gap, depth + gap + q.peg))
        extras.push({
          label: 'Removable peg ' + (row * 3 + col + 2),
          printFace: 'top',
          componentKey: JSON.stringify(['maze-peg', q.peg, q.slope, d]),
          solid: c.union(
            upright(x, y - depth, at, stem, seat - y + depth + 0.3),
            upright(x, seat, at, q.peg / 2, d * 0.78),
          ),
        })
      }
      // A slanting fence guides the outside approach toward a gap between pegs.
      const outerPeg = z + shift - side * pegPitch
      const fenceStart = x - q.rowPitch * 0.45
      walls.push(
        c.keep(
          c
            .union(
              upright(
                fenceStart,
                floor(fenceStart) - t,
                z - side * (chamber + t / 2),
                t / 2,
                d * 0.78 + t,
              ),
              upright(x, y - t, outerPeg - side * (q.peg / 2 + t), t / 2, d * 0.78 + t),
            )
            .hull(),
        ),
      )
    }
  } else {
    const px = length * 0.55,
      y = floor(px),
      dialY = y + d + 6,
      dialT = 3.2
    const angle = (22 * Math.PI) / 180,
      indexR = 10,
      shaft = 2.3,
      pinR = 1.6
    // A vertical axle lets marbles in the two lanes rotate the same flag in opposite directions.
    walls.push(strip(0, length, -t, d * 0.3, z - t / 2, t))
    walls.push(c.box([t, d + t, width + 2 * t], [length - t, floor(length) - t, z - half - t]))
    walls.push(
      upright(px, y - 1, z, 4.2, dialY - y + 1 - gap),
      upright(px, y, z, shaft, dialY - y + dialT + 1),
    )
    const rotorParts = [
      upright(px, dialY, z, 13, dialT),
      c.box([3, 3, lanes + 5], [px - 1.5, dialY, z - lanes / 2 - 2.5]),
      c.box([16, 3, 3], [px - 16, dialY, z - 1.5]),
    ]
    for (const side of [-1, 1]) {
      const at = z + (side * lanes) / 2
      rotorParts.push(c.box([3, dialY - y - q.trigger + 1, 5], [px - 1.5, y + q.trigger, at - 2.5]))
    }
    let rotor = c.cut(c.union(...rotorParts), upright(px, dialY - 1, z, shaft + gap, dialT + 2))
    for (const sign of [-1, 1])
      rotor = c.cut(
        rotor,
        upright(
          px + indexR * Math.cos(angle),
          dialY - 1,
          z + sign * indexR * Math.sin(angle),
          pinR + gap,
          dialT + 2,
        ),
      )
    extras.push({
      label: 'Finish flag and triggers',
      printFace: 'top',
      solid: rotor,
      motion: {
        pivot: [px, dialY, z],
        axis: [0, 1, 0],
        initial: 0,
        limits: [-angle, angle],
        latch: angle,
        hulls: rotorParts.map((s) => s.getMesh().vertProperties.slice()),
      },
    })
    const gx = px + indexR,
      guideY = dialY + dialT + 2,
      post = px + 21
    const footY = guideY - 5
    walls.push(
      c.box([7, footY - floor(post) + 0.4, 6], [post - 3.5, floor(post) - 0.4, z - 3]),
      c.box([3.4, 6, 3], [post - 1.7, footY - 0.1, z - 1.5]),
    )
    const guide = c.union(
      c.box([post - gx + 8, 3.8, 7], [gx - 4, guideY, z - 3.5]),
      c.box([7, 5.3 - gap, 6], [post - 3.5, footY + gap, z - 3]),
    )
    extras.push({
      label: 'Lift-off latch guide',
      printFace: 'top',
      solid: c.cut(
        c.cut(
          guide,
          c.box([3.4 + 2 * gap, 7, 3 + 2 * gap], [post - 1.7 - gap, footY - 0.2, z - 1.5 - gap]),
        ),
        upright(gx, guideY - 1, z, pinR + gap, 6),
      ),
    })
    const tip = dialY + dialT + 0.12,
      handle = guideY + 4 + dialT + 1
    extras.push({
      label: 'Gravity locking pin',
      printFace: 'top',
      solid: c.union(
        upright(gx, tip, z, pinR, handle - tip + 1),
        c.box([5, 2.4, 8], [gx - 2.5, handle, z - (q.resetSide ? 2 : 6)]),
      ),
      motion: { pivot: [gx, tip, z], axis: [0, -1, 0], initial: 0, lockPin: true, slide: dialT },
    })
  }
  let body = c.union(...walls)
  for (const cut of cuts) body = c.cut(body, cut)
  const port = (x: number): Port => ({
    pos: [p.direction * x, floor(x), z],
    dir: [p.direction, 0, 0],
    mode: 'track',
    width,
  })
  if (p.direction === -1) {
    body = c.keep(body.mirror([1, 0, 0]))
    anchor[0] *= -1
    spawn[0] *= -1
    for (const part of extras) {
      part.solid = c.keep(part.solid.mirror([1, 0, 0]))
      if (part.motion) {
        part.motion.pivot[0] *= -1
        if (!part.motion.slide) part.motion.axis[1] *= -1
        for (const hull of part.motion.hulls ?? [])
          for (let i = 0; i < hull.length; i += 3) hull[i] *= -1
      }
    }
  }
  return {
    body,
    extras,
    anchor,
    spawn,
    inlet: p.kind === 'gridgate' ? undefined : port(0),
    outlet: p.kind === 'finishflag' ? undefined : port(length),
    target: port(length).pos,
  }
}
