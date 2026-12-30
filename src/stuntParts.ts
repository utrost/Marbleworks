import type { Manifold } from 'manifold-3d'
import type { Extra, tooling } from './mechanics'
import type { Numbers, Piece, V3 } from './model'

type Tools = ReturnType<typeof tooling>
type Point = [number, number]
function strip(c: Tools, points: Point[], thickness: number, width: number, back: number) {
  return c.profile(
    [...points.map(([x, y]): Point => [x, y - thickness]), ...points.slice().reverse()],
    width,
    back,
  )
}

export function pocketWheel(c: Tools, p: Piece, h: Numbers) {
  const q = p.shape,
    t = h.thickness,
    d = h.marble,
    w = d + h.clearance,
    z = q.offset
  const r = q.radius,
    clearance = q.bearing,
    ax = r + 18,
    ay = -q.entry,
    bore = 1.8 + clearance
  const outer = r + 2,
    end = ax + r + q.exit,
    exitY = ay - outer - 9
  if (2 * (r - d / 2) * Math.sin(Math.PI / q.pockets) < d + 2.6)
    throw Error('Increase wheel radius or reduce pocket count to fit this marble.')
  const base = z - w / 2,
    front = z + w / 2
  const arc = (radius: number): Point[] =>
    Array.from({ length: 65 }, (_, i) => {
      const a = ((134 + (136 * i) / 64) * Math.PI) / 180
      return [ax + radius * Math.cos(a), ay + radius * Math.sin(a)]
    })
  const inner = arc(outer),
    backArc = arc(outer + t)
  const cradle = c.profile([...backArc, ...inner.slice().reverse()], w + 2 * t, base - t)
  const feederEnd = ax - r * 0.58 - d * 0.45
  const inFloor = strip(
    c,
    [
      [0, 0],
      [feederEnd, -6],
    ],
    t,
    w + 2 * t,
    base - t,
  )
  const outFloor = strip(
    c,
    [
      [ax - 0.8, ay - outer],
      [end, exitY],
    ],
    t,
    w + 2 * t,
    base - t,
  )
  const barrierX = feederEnd + w + 4,
    barrierY = ay + r + 2
  const guide = c.box(
    [t, d + 9 + Math.max(0, -barrierY), w + 2 * t],
    [barrierX, barrierY, base - t],
  )
  const silhouette: Point[] = [
    [0, -t],
    [ax - outer - t, ay],
    [ax - outer * 0.74, ay - outer * 0.82],
    [ax, ay - outer - t],
    [end, exitY - t],
    [end, exitY + d * 0.7],
    [ax + r * 0.68, ay - outer + d * 0.7],
    [ax + r * 0.55, ay],
    [barrierX + t, Math.max(0, barrierY) + d + 9],
    [0, d * 0.8],
  ]
  const pinX = end - 10,
    pinY = exitY + 4,
    key = 1.6
  const hole = (solid: Manifold, face: number) =>
    c.cut(solid, c.tube(bore, t + 2, [ax, ay, face - 1]))
  const rear = hole(c.profile(silhouette, t, base - t), base - t)
  // The removable face slides over an anti-rotation pin and is retained by the axle clip.
  const face = front + t + clearance
  let cover = hole(c.profile(silhouette, t, face), face)
  cover = c.cut(cover, c.tube(key + clearance, t + 2, [pinX, pinY, face - 1]))
  const windowRadius = r * 0.19
  for (const a of [132, 172, 212, 250]) {
    const theta = (a * Math.PI) / 180
    cover = c.cut(
      cover,
      c.tube(windowRadius, t + 2, [
        ax + r * 0.61 * Math.cos(theta),
        ay + r * 0.61 * Math.sin(theta),
        face - 1,
      ]),
    )
  }
  const sill = c.box([15, d * 0.6 + t, t], [end - 17, exitY - t * 0.6, front])
  const body = c.union(
    rear,
    inFloor,
    outFloor,
    cradle,
    guide,
    sill,
    c.tube(key, 2 * t + clearance, [pinX, pinY, front + t - 0.3]),
  )
  const hub = bore + 2.3,
    dw = w - 2 * clearance,
    dz = base + clearance
  const rotorParts = [c.tube(hub, dw, [ax, ay, dz])]
  for (let i = 0; i < q.pockets; i++) {
    const blade = c.box([r - 1.6, 2.4, dw], [0, -1.2, 0])
    const lip = c.box([2.4, 4.2, dw], [r - 3.8, -1.2, 0])
    rotorParts.push(
      c.move(c.keep(c.union(blade, lip).rotate([0, 0, ((i + 0.12) * 360) / q.pockets])), [
        ax,
        ay,
        dz,
      ]),
    )
  }
  const rotor = c.cut(c.union(...rotorParts), c.tube(bore, dw + 2, [ax, ay, dz - 1]))
  const extras: Extra[] = [
    { solid: cover, label: 'Wheel front cover' },
    {
      solid: rotor,
      label: 'Pocket rotor',
      motion: {
        axis: [0, 0, 1],
        pivot: [ax, ay, z],
        initial: 0,
        hulls: rotorParts.map((m) => m.getMesh().vertProperties.slice()),
      },
    },
  ]
  return {
    body,
    extras,
    ax,
    ay,
    back: base - t,
    face: face + t,
    anchor: [ax + 5, ay - outer - 45 / (end - ax), z] as V3,
    spawn: [6, (-6 * 6) / feederEnd, z] as V3,
    outlet: [end, exitY, z] as V3,
  }
}

// Each row encodes five columns of a raised, printable capital.
const alphabet = [
  [14, 17, 17, 31, 17, 17, 17],
  [30, 17, 17, 30, 17, 17, 30],
  [14, 17, 16, 16, 16, 17, 14],
  [30, 17, 17, 17, 17, 17, 30],
  [31, 16, 16, 30, 16, 16, 31],
  [31, 16, 16, 30, 16, 16, 16],
  [14, 17, 16, 23, 17, 17, 15],
  [17, 17, 17, 31, 17, 17, 17],
  [31, 4, 4, 4, 4, 4, 31],
  [7, 2, 2, 2, 2, 18, 12],
  [17, 18, 20, 24, 20, 18, 17],
  [16, 16, 16, 16, 16, 16, 31],
  [17, 27, 21, 21, 17, 17, 17],
  [17, 25, 25, 21, 19, 19, 17],
  [14, 17, 17, 17, 17, 17, 14],
  [30, 17, 17, 30, 16, 16, 16],
  [14, 17, 17, 17, 21, 18, 13],
  [30, 17, 17, 30, 20, 18, 17],
  [15, 16, 16, 14, 1, 1, 30],
  [31, 4, 4, 4, 4, 4, 4],
  [17, 17, 17, 17, 17, 17, 14],
  [17, 17, 17, 17, 17, 10, 4],
  [17, 17, 17, 21, 21, 27, 17],
  [17, 17, 10, 4, 10, 17, 17],
  [17, 17, 10, 4, 4, 4, 4],
  [31, 1, 2, 4, 8, 16, 31],
]
export function letterRail(c: Tools, p: Piece, h: Numbers) {
  const q = p.shape,
    t = h.thickness,
    d = h.marble,
    w = d + h.clearance,
    z = q.offset,
    L = q.length
  const ax = L * 0.5,
    floor = -q.fall / 2,
    ay = floor + d + 3,
    bore = 1.8 + q.bearing,
    hub = bore + 1.4
  const rear = z - w / 2 - t,
    front = z + w / 2,
    face = front + t + q.bearing
  const trough = c.union(
    strip(
      c,
      [
        [0, 0],
        [L, -q.fall],
      ],
      t,
      w + 2 * t,
      rear,
    ),
    ...[rear, front].map((at) =>
      c.profile(
        [
          [0, -t],
          [L, -q.fall - t],
          [L, -q.fall + d * 0.64],
          [0, d * 0.64],
        ],
        t,
        at,
      ),
    ),
  )
  const ear = (at: number) => c.box([12, ay - floor + 5, t], [ax - 6, floor, at])
  const backEar = c.cut(ear(rear), c.tube(bore, t + 2, [ax, ay, rear - 1]))
  const saddle = c.cut(
    c.cut(ear(front), c.tube(hub + q.bearing, t + 2, [ax, ay, front - 1])),
    c.box([2 * (hub + q.bearing), 8, t + 2], [ax - hub - q.bearing, ay, front - 1]),
  )
  const s = q.size,
    center = q.size * 0.7 + 5,
    tileT = 1.6,
    near = rear + t + q.bearing
  const tilt = 80,
    a = (tilt * Math.PI) / 180
  // Build the legend in its final upright pose, then turn it back to its armed position.
  const finalX = -center * Math.sin(a) + 2.4 * Math.cos(a),
    finalY = center * Math.cos(a) + 2.4 * Math.sin(a)
  const tiltBack = (solid: Manifold) => c.move(c.keep(solid.rotate([0, 0, -tilt])), [ax, ay, 0])
  const tile = c.box([s, s, tileT], [finalX - s / 2, finalY - s / 2, face])
  const pixels: Manifold[] = [],
    unit = s / 9
  for (const [row, bits] of alphabet[q.letter].entries())
    for (let i = 0; i < 5; i++)
      if (bits & (1 << (4 - i))) {
        const col = p.direction === 1 ? i : 4 - i
        pixels.push(
          c.box(
            [unit * 1.03, unit * 1.03, 0.65],
            [finalX + (col - 2.5) * unit, finalY + (2.5 - row) * unit, face + tileT - 0.08],
          ),
        )
      }
  const arm = c.box([3.2, center, tileT], [ax - 0.4, ay, face])
  const flag = tiltBack(c.union(tile, ...pixels))
  const sleeve = c.tube(hub, face + tileT - near, [ax, ay, near])
  const trigger = c.box([2.2, q.tip, w * 0.46], [ax - 1.1, ay - q.tip, z - w * 0.23])
  const rotor = c.cut(
    c.union(sleeve, arm, flag, trigger),
    c.tube(bore, face + tileT - near + 2, [ax, ay, near - 1]),
  )
  // The stop lug swings beneath the shaft, behind the tile. A pair of fixed pins
  // brackets its travel on the rear face of the frame.
  const armR = 7,
    stopZ = rear - 2.8,
    stopT = 1.6,
    peg = 1.35
  const stopHub = c.cut(
    c.tube(hub, near - stopZ + 0.5, [ax, ay, stopZ]),
    c.tube(bore, near - stopZ + 2, [ax, ay, stopZ - 0.4]),
  )
  const rearArm = c.box([2 * peg, armR + 0.3, stopT], [ax - peg, ay - armR, stopZ])
  const rearLug = c.tube(peg, stopT, [ax, ay - armR, stopZ])
  // A clearance slot admits the keyed sleeve and permits vertical assembly.
  const rearSlot = c.cut(
    c.cut(backEar, c.tube(hub + q.bearing, t + 2, [ax, ay, rear - 1])),
    c.box([2 * (hub + q.bearing), 8, t + 2], [ax - hub - q.bearing, ay, rear - 1]),
  )
  const stops = [
    [-2 * peg - 0.12, -armR],
    [
      armR * Math.sin(a) + (2 * peg + 0.12) * Math.cos(a),
      -armR * Math.cos(a) + (2 * peg + 0.12) * Math.sin(a),
    ],
  ].map(([x, y]) =>
    c.union(
      c.tube(peg, rear + t - stopZ, [ax + x, ay + y, stopZ]),
      c.box([2 * peg, ay + y - floor + 1, t], [ax + x - peg, floor, rear]),
    ),
  )
  // The cover hides the upright tile until the marble swings it to the left.
  const maskHalf = s * 0.59 + 0.3,
    postX = ax + 2.4 + maskHalf + 2
  const maskZ = face + tileT + 0.65 + q.bearing
  const cover = c.union(
    c.box(
      [2 * maskHalf + 3, 2 * maskHalf, t],
      [ax + 2.4 - maskHalf, ay + center - maskHalf, maskZ],
    ),
    c.box([3, center + ay - floor + maskHalf + 0.3, t], [postX - 1.5, floor - 0.3, front]),
    c.box([3, 3, maskZ - front + t], [postX - 1.5, ay + center - 1.5, front]),
  )
  const bearingZ = stopZ - q.bearing - t
  const support = c.union(
    c.cut(
      c.box([10, ay - floor + 5, t], [ax - 5, floor, bearingZ]),
      c.tube(bore, t + 2, [ax, ay, bearingZ - 1]),
    ),
    c.box([10, t + 1, rear - bearingZ + t], [ax - 5, floor - 0.7, bearingZ]),
  )
  const moving = c.cut(
    c.union(rotor, stopHub, rearArm, rearLug),
    c.tube(bore, face + tileT - stopZ + 2, [ax, ay, stopZ - 1]),
  )
  return {
    body: c.union(trough, rearSlot, saddle, cover, support, ...stops),
    extras: [
      {
        label: 'Flip tile ' + String.fromCharCode(65 + q.letter),
        solid: moving,
        motion: {
          axis: [0, 0, 1],
          pivot: [ax, ay, z],
          initial: 0,
          limits: [0, a],
          hulls: [sleeve, arm, tiltBack(tile), trigger].map((m) =>
            m.getMesh().vertProperties.slice(),
          ),
        },
      },
    ] as Extra[],
    ax,
    ay,
    back: bearingZ,
    face: face + tileT,
    anchor: [L * 0.25, -q.fall * 0.25, z] as V3,
    spawn: [6, (-q.fall * 6) / L, z] as V3,
    outlet: [L, -q.fall, z] as V3,
  }
}
