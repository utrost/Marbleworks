import { baseSites, address, noBase } from './panels'
import type { Manifold, ManifoldToplevel } from 'manifold-3d'
import { type Geometry, type Numbers, type Piece, type V3, type Port } from './model'

import { pocketWheel, letterRail } from './stuntParts'

export function tooling(api: ManifoldToplevel, keep: (m: Manifold) => Manifold) {
  function move(m: Manifold, pos: V3) {
    return keep(m.translate(pos))
  }
  function box(size: V3, pos: V3) {
    return move(keep(api.Manifold.cube(size)), pos)
  }
  function tube(radius: number, length: number, pos: V3) {
    return move(keep(api.Manifold.cylinder(length, radius, radius, 48)), pos)
  }
  function profile(points: [number, number][], depth: number, z: number) {
    return move(keep(api.Manifold.extrude([points], depth)), [0, 0, z])
  }
  function union(...parts: Manifold[]) {
    return keep(api.Manifold.union(parts))
  }
  function cut(part: Manifold, tool: Manifold) {
    return keep(part.subtract(tool))
  }
  return { api, keep, move, box, tube, profile, union, cut }
}
type Tools = ReturnType<typeof tooling>
export interface Extra {
  label: string
  solid: Manifold
  wallHardware?: boolean
  printFace?: Geometry['printFace']
  componentKey?: string
  printSolid?: Manifold
  motion?: Geometry['motion']
}
export function hookShoe(
  c: Tools,
  h: Numbers,
  x: number,
  y: number,
  inline = false,
  shallow = false,
) {
  const fit = h.hookFit,
    neck = 4.8 - 2 * fit,
    panel = h.panel + fit
  // The hook neck seats at the bottom of the rounded slot; the tail drops behind the panel.
  const hooks = [-20, 20].map((dx) =>
    c.union(
      c.box([neck, 4, panel + 2], [x + dx - neck / 2, y - 5.8, -panel]),
      c.box([neck, 9.5, 2.6], [x + dx - neck / 2, y - 11.3, -panel - 2.4]),
    ),
  )
  const plate = c.box([49, inline ? 17 : 25, 3], [x - 24.5, y - (inline ? 12 : 20), 0])
  // A headed rail slides up into the open bottom of the track-side socket.
  const rail = c.union(
    c.box([9, 15, shallow ? 1.8 : 3], [x - 4.5, y - 11, 2.8]),
    c.box([15, 15, shallow ? 1.8 : 3], [x - 7.5, y - 11, shallow ? 4.4 : 5.6]),
  )
  const rails = inline ? [-12, 12].map((dx) => c.move(rail, [dx, 0, 0])) : [rail]
  const bracket = c.union(plate, ...rails, ...hooks)
  const socket = c.cut(
    c.box([22, 18, shallow ? 5 : 8], [x - 11, y - 11, 3 + fit]),
    c.union(
      c.box([9 + 2 * fit, 16 + fit, 4], [x - 4.5 - fit, y - 12, 2.5]),
      c.box(
        [15 + 2 * fit, 16 + fit, (shallow ? 1.8 : 3) + 2 * fit],
        [x - 7.5 - fit, y - 12, (shallow ? 4.4 : 5.6) - fit],
      ),
    ),
  )
  return { bracket, socket }
}
export function skadisMount(c: Tools, p: Piece, h: Numbers, anchor: V3) {
  const [ax, ay, az] = anchor,
    wantedX = p.x + ax,
    wantedY = p.y + ay - 5
  const candidates = baseSites(h, wantedX, wantedY).filter((s) => Math.abs(s.x - wantedX) <= 62)
  candidates.sort(
    (a, b) =>
      Math.hypot(a.x - wantedX, a.y - wantedY) - Math.hypot(b.x - wantedX, b.y - wantedY) ||
      b.y - a.y ||
      b.x - a.x,
  )
  const site = candidates[0]
  if (!site) return noBase(h, wantedX, wantedY)
  const x = site.x - p.x,
    y = site.y - p.y
  const { bracket, socket } = hookShoe(c, h, x, y)
  const fit = h.hookFit
  // Leave the slide channel clear. The beam bridges from its front face to the track underside.
  const z = 11 + fit
  if (az < z + 1) throw Error('Increase wall offset to clear the SKÅDIS socket.')
  const beam = c.box([8, 6, az - z + 1], [ax - 4, ay - h.thickness - 5.3, z])
  const pad = c.box([12, 8, 2.7], [x - 6, y - 8, z - 0.6])
  const strap = c.keep(
    c.union(pad, c.box([8, 6, 2.7], [ax - 4, ay - h.thickness - 5.3, z - 0.5])).hull(),
  )
  return { receiver: c.union(socket, strap, beam), bracket, base: address(site) }
}

export function mechanism(c: Tools, p: Piece, h: Numbers) {
  const q = p.shape,
    t = h.thickness,
    d = h.marble,
    w = d + h.clearance,
    z = q.offset,
    extras: Extra[] = []
  const port = (pos: V3, dir: V3, vertical = false): Port => ({
    pos,
    dir,
    mode: vertical ? 'vertical' : 'track',
    width: w,
  })
  let body: Manifold, anchor: V3, spawn: V3, inlet: Port, outlet: Port, alternate: Port | undefined
  const shaft = 1.8,
    bore = shaft + q.bearing
  function axle(y: number, x: number, depth: number, center = z) {
    const end = center + depth / 2 + 0.5
    const pin = c.union(
      c.tube(shaft, depth + 1.5, [x, y, center - depth / 2 - 1]),
      c.tube(shaft + 1.4, 1.4, [x, y, center - depth / 2 - 2]),
      c.tube(shaft - 0.4, 1.35, [x, y, end - 0.05]),
      c.tube(shaft, 0.8, [x, y, end + 1.25]),
    )
    const ring = c.cut(
      c.tube(shaft + 1.8, 1.15, [x, y, end + 0.05]),
      c.tube(shaft - 0.32, 1.6, [x, y, end - 0.1]),
    )
    const clip = c.cut(ring, c.box([2.35, 5, 2], [x - 1.175, y, end - 0.2]))
    extras.push({ label: 'Headed axle', solid: pin }, { label: 'Axle retaining clip', solid: clip })
  }
  if (p.kind === 'wheel' || p.kind === 'letters') {
    const m = p.kind === 'wheel' ? pocketWheel(c, p, h) : letterRail(c, p, h)
    body = m.body
    extras.push(...m.extras)
    axle(m.ay, m.ax, m.face - m.back, (m.face + m.back) / 2)
    anchor = m.anchor
    spawn = m.spawn
    inlet = port([0, 0, z], [1, 0, 0])
    outlet = port(m.outlet, [1, 0, 0])
  } else if (p.kind === 'turnout') {
    const arm = q.arm,
      L = arm + 18,
      slope = Math.tan((q.slope * Math.PI) / 180),
      base = -64,
      py = -36
    const side = w / 2,
      exitY = base - L * slope,
      rad = (q.angle * Math.PI) / 180
    const bottom = c.profile(
      [
        [-L, exitY - t],
        [0, base - t],
        [L, exitY - t],
        [L, exitY],
        [0, base],
        [-L, exitY],
      ],
      w + 2 * t,
      z - side - t,
    )
    const cheek: [number, number][] = [
      [-L, exitY - t],
      [0, base - t],
      [L, exitY - t],
      [L, exitY + d * 0.85],
      [arm + 4, py + 5],
      [side + 2, -5],
      [-side - 2, -5],
      [-arm - 4, py + 5],
      [-L, exitY + d * 0.85],
    ]
    const back = c.profile(cheek, t, z - side - t)
    let front = c.profile(cheek, t, z + side)
    for (const y of [py + 8, py - 13])
      front = c.cut(front, c.box([arm * 1.35, 6, t + 2], [-arm * 0.675, y, z + side - 1]))
    const guides = [-1, 1].map((s) =>
      c.box([t, 15, w + 2 * t], [s > 0 ? side : -side - t, -10, z - side - t]),
    )
    const stops = [-1, 1].map((s) =>
      c.tube(2, w + 2 * t, [s * (arm - 3), py - (arm - 3) * Math.tan(rad) - 3.4, z - side - t]),
    )
    body = c.cut(
      c.union(bottom, back, front, ...guides, ...stops),
      c.tube(bore, w + 2 * t + 2, [0, py, z - side - t - 1]),
    )
    const width = w - 1.6,
      finH = arm * 0.94,
      finT = 2.8
    const wing = c.box([2 * arm, 2.6, width], [-arm, py - 1.3, z - width / 2]),
      fin = c.box([finT, finH, width], [-finT / 2, py, z - width / 2])
    const rotor = c.cut(
      c.union(wing, fin, c.tube(bore + 1.6, width, [0, py, z - width / 2])),
      c.tube(bore, width + 2, [0, py, z - width / 2 - 1]),
    )
    extras.push({
      label: 'Turnout paddle',
      solid: rotor,
      motion: {
        axis: [0, 0, 1],
        pivot: [0, py, z],
        initial: rad,
        limits: [-rad, rad],
        boxes: [
          { at: [0, 0, 0], size: [2 * arm, 2.6, width] },
          { at: [0, finH / 2, 0], size: [finT, finH, width] },
        ],
      },
    })
    axle(py, 0, w + 2 * t)
    anchor = [0, base, z]
    inlet = port([0, 5, z], [0, -1, 0], true)
    spawn = [0, 7, z]
    outlet = port([L, exitY, z], [1, 0, 0])
    alternate = port([-L, exitY, z], [-1, 0, 0])
  } else if (p.kind === 'bucket') {
    const L = q.cup,
      py = -22,
      lip = q.pivot,
      tail = lip - L,
      B = w + 2 * t
    const panParts = [
      c.box([L, t, B], [tail, py + 2, z - B / 2]),
      c.box([t, d * 0.95, B], [tail, py + 2, z - B / 2]),
      ...[-1, 1].map((s) =>
        c.profile(
          [
            [tail, py + 2],
            [lip, py + 2],
            [lip, py + 5],
            [tail, py + d + 3],
          ],
          t,
          z + (s > 0 ? B / 2 - t : -B / 2),
        ),
      ),
      c.profile(
        [
          [lip - 7, py + 2],
          [lip + 2, py + 6],
          [lip + 2, py + 6 + t],
          [lip - 7, py + 2 + t],
        ],
        B,
        z - B / 2,
      ),
      c.tube(bore + 2, B, [0, py, z - B / 2]),
      c.box([q.weight, 3, B * 0.65], [-q.weight, py - 2, z - B * 0.325]),
      c.box([8, 12, B * 0.7], [-q.weight, py - 12, z - B * 0.35]),
    ]
    const pan = c.union(...panParts)
    const rad = Math.PI / 180
    extras.push({
      label: 'Counterweighted bucket',
      solid: c.cut(pan, c.tube(bore, B + 2, [0, py, z - B / 2 - 1])),
      motion: {
        pivot: [0, py, z],
        axis: [0, 0, 1],
        initial: 0,
        limits: [-68 * rad, 0],
        hulls: panParts.map((s) => s.getMesh().vertProperties.slice()),
      },
    })
    const side = B / 2 + 1,
      bottom = py - lip - 19,
      end = lip + 32
    const cheeks = [z - side - t, z + side].map((at) =>
      c.profile(
        [
          [tail - 3, bottom - 3],
          [end, bottom - 10],
          [end, bottom + d * 0.45],
          [lip + 4, bottom + d],
          [5, py + 5],
          [-5, py + 5],
          [tail - 3, bottom + 12],
        ],
        t,
        at,
      ),
    )
    const floor = c.profile(
      [
        [tail - 3, bottom - 3],
        [end, bottom - 10],
        [end, bottom - 7],
        [tail - 3, bottom],
      ],
      2 * side + 2 * t,
      z - side - t,
    )
    const stopX = tail + 4
    const stopPosts = [z - side - t, z + side].map((zz) =>
      c.profile(
        [
          [tail - 3, bottom],
          [3, bottom],
          [3, py + 3],
          [stopX, py + 8],
          [stopX - 3, py + 8],
        ],
        t,
        zz,
      ),
    )
    const stops = [z - side - t, z + side - 3.5].flatMap((zz) => [
      c.tube(2, t + 3.5, [stopX, py - 0.2, zz]),
      c.tube(2, t + 3.5, [lip * 0.38, py - lip * 0.95, zz]),
    ])
    body = c.cut(
      c.union(floor, ...cheeks, ...stopPosts, ...stops),
      c.tube(bore, 2 * side + 2 * t + 2, [0, py, z - side - t - 1]),
    )
    axle(py, 0, 2 * side + 2 * t)
    anchor = [tail + 2, bottom, z]
    spawn = [lip * 0.65, py + t + 3, z]
    inlet = port([spawn[0], 5, z], [0, -1, 0], true)
    outlet = port([end, bottom - 7, z], [1, 0, 0])
  } else {
    const H = q.height,
      P = q.pitch,
      blade = d * 0.82 + 3,
      R = blade + q.bearing,
      hub = blade - d * 0.78,
      clear = q.bearing,
      cz = z + R
    if (P < d + 2.6 + h.clearance)
      throw Error('Increase screw pitch for the marble and flight thickness.')
    if (H <= 2 * P + 1.55 * d + 30)
      throw Error('Increase lift height or reduce pitch so the outlet is above the intake.')
    const vert = (r: number, height: number, x: number, y: number, zz: number) =>
      c.move(c.keep(c.api.Manifold.cylinder(height, r, r, 72).rotate([-90, 0, 0])), [x, y, zz])
    const half = w / 2,
      channel = hub + half + 0.8,
      tip = channel + 3.4 * d
    const shell = c.cut(
      c.union(vert(R + t, H, 0, 0, cz), vert(half + t, H, channel, 0, cz)),
      c.union(vert(R, H + 2, 0, -1, cz), vert(half, H + 2, channel, -1, cz)),
    )
    const feed = P + 3
    const inletCut = c.box([w, d + 4, R + t + 1], [channel - half, feed, cz])
    const discharge = H - P - d * 0.55
    const outletCut = c.box(
      [w, H - discharge + 0.5, R + t + 2],
      [channel - half, discharge, cz - R - t - 1],
    )
    const ramp = (x0: number, x1: number, y0: number, y1: number, shift = 0) =>
      c.union(
        c.profile(
          [
            [x0, y0 - t],
            [x1, y1 - t],
            [x1, y1],
            [x0, y0],
          ],
          w + 2 * t,
          cz + shift - half - t,
        ),
        ...[cz + shift - half - t, cz + shift + half].map((zz) =>
          c.profile(
            [
              [x0, y0 - t],
              [x1, y1 - t],
              [x1, y1 + d * 0.7],
              [x0, y0 + d * 0.7],
            ],
            t,
            zz,
          ),
        ),
      )
    const journal = 3.1
    const bottom = c.cut(
      c.union(vert(R + t, t, 0, -t, cz), vert(half + t, t, channel, -t, cz)),
      vert(journal + clear, t + 2, 0, -t - 1, cz),
    )
    const entryLength = half + t + 23
    const intake = c.cut(
      c.move(
        c.keep(
          c.move(ramp(half - 1, entryLength, feed, feed + 6), [0, 0, -cz]).rotate([0, -90, 0]),
        ),
        [channel, 0, cz],
      ),
      vert(R + 0.1, H, 0, 0, cz),
    )
    const bend = d,
      endAngle = Math.PI * 0.29,
      endZ = bend * (1 - Math.cos(endAngle)),
      elbowY = discharge + half - bend * Math.sin(endAngle)
    const elbow = (radius: number) => {
      let previous: Manifold | undefined
      const segments: Manifold[] = []
      const sphere = c.keep(c.api.Manifold.sphere(radius, 32))
      for (let i = 0; i <= 13; i++) {
        const angle = (Math.min(i, 12) * endAngle) / 12,
          ball = c.move(sphere, [
            channel,
            elbowY + bend * Math.sin(angle) - (i === 13 ? 5 : 0),
            cz - (i === 13 ? entryLength : bend * (1 - Math.cos(angle))),
          ])
        if (previous) segments.push(c.keep(c.union(previous, ball).hull()))
        previous = ball
      }
      return c.union(...segments)
    }
    const passage = elbow(half + 0.6)
    const spout = half + 8,
      dropZ = -(spout + 3),
      dropY = discharge - d - 8
    const dischargeRamp = c.move(
      c.keep(c.move(ramp(endZ, spout, discharge, discharge - 5), [0, 0, -cz]).rotate([0, 90, 0])),
      [channel, 0, cz],
    )
    const outletAssembly = c.union(c.cut(c.cut(shell, inletCut), outletCut), dischargeRamp)
    const openEnd = c.box(
      [w + 1, d + 2, entryLength + 2],
      [channel - half - 0.5, discharge, cz - endZ - entryLength - 1],
    )
    const openStart = vert(half + 0.6, H + 2, channel, -1, cz)
    const receiverPieces: Manifold[] = []
    const bins = [
      [channel - 1.1 * d, dropY, w * 0.95],
      [channel + d, dropY - 5, w * 0.95],
      [tip, dropY - 13, half],
    ]
    for (let i = 1; i < bins.length; i++) {
      for (let band = 0; band < 3; band++) {
        const sections = [bins[i - 1], bins[i]].map(([x, y, radius]) => {
          if (band === 0)
            return c.box([0.3, t, 2 * radius + 2 * t], [x - 0.15, y - t, cz + dropZ - radius - t])
          const wallHeight = x === tip ? d * 0.73 : band === 1 ? 2.45 * d : d * 0.8
          return c.box(
            [0.3, wallHeight + t, t],
            [x - 0.15, y - t, cz + dropZ + (band === 1 ? -radius - t : radius)],
          )
        })
        receiverPieces.push(c.keep(c.union(...sections).hull()))
      }
    }
    const receiver = c.cut(
      c.union(
        ...receiverPieces,
        c.box(
          [t, d * 1.7, 2 * w * 0.95 + 2 * t],
          [bins[0][0] - t + 0.2, dropY - t, cz + dropZ - w * 0.95 - t],
        ),
      ),
      vert(R + 0.1, H, 0, 0, cz),
    )
    const bridge = c.box([t, 8, -dropZ - half + t], [channel + half, dropY - 1, cz + dropZ + half])
    body = c.union(
      c.cut(c.cut(c.cut(outletAssembly, passage), openEnd), openStart),
      bottom,
      intake,
      receiver,
      bridge,
    )
    const vs: number[] = [],
      ix: number[] = [],
      start = 1.3,
      extent = H - P + 0.2 * d - start,
      N = Math.ceil((extent / P) * 64)
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        ang = (extent / P) * 2 * Math.PI * u
      for (const [rr, dy] of [
        [hub - 0.6, 0],
        [blade, 0],
        [blade, 2.4],
        [hub - 0.6, 2.4],
      ])
        vs.push(rr * Math.cos(ang), start + extent * u + dy, cz + rr * Math.sin(ang))
      if (i)
        for (let k = 0; k < 4; k++) {
          const a = (i - 1) * 4 + k,
            b = (i - 1) * 4 + ((k + 1) % 4)
          ix.push(a, b, b + 4, a, b + 4, a + 4)
        }
    }
    ix.push(0, 2, 1, 0, 3, 2, 4 * N, 4 * N + 1, 4 * N + 2, 4 * N, 4 * N + 2, 4 * N + 3)
    const raw = new c.api.Mesh({
      numProp: 3,
      vertProperties: new Float32Array(vs),
      triVerts: new Uint32Array(ix),
    })
    let flight = c.keep(new c.api.Manifold(raw))
    if (flight.volume() < 0) {
      for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]
      flight = c.keep(
        new c.api.Manifold(
          new c.api.Mesh({
            numProp: 3,
            vertProperties: new Float32Array(vs),
            triVerts: new Uint32Array(ix),
          }),
        ),
      )
    }
    const shaft = c.union(
      vert(hub, H - 6, 0, 0.7, cz),
      c.cut(
        vert(journal, H + t + 13, 0, -t - 1, cz),
        c.box([journal, 9, 2 * journal + 1], [journal * 0.48, H + 4, cz - journal - 0.5]),
      ),
    )
    const rotor = c.union(flight, shaft)
    const rim = c.cut(vert(R + t, t, 0, H, cz), vert(R - 3, t + 2, 0, H - 1, cz))
    const pilot = c.cut(vert(R - clear, 2.4, 0, H - 2.2, cz), vert(R - 3, 3, 0, H - 2.4, cz))
    const cap = c.cut(
      c.cut(
        c.union(
          rim,
          pilot,
          c.box([2 * R, t, 9], [-R, H, cz - 4.5]),
          vert(journal + 2.6, t, 0, H, cz),
        ),
        vert(journal + clear, t + 2, 0, H - 1, cz),
      ),
      c.box([2 * R, 6, 2 * R], [R, H - 3, cz - R]),
    )
    const keyhole = c.cut(
      vert(journal + clear, 9, 0, H + 3.8, cz),
      c.box([journal, 10, 2 * journal + 2], [journal * 0.48 + clear, H + 3.5, cz - journal - 1]),
    )
    const crank = c.cut(
      c.union(
        vert(journal + 2.8, 6, 0, H + 4.4, cz),
        c.box([q.crank + journal, 4, 2 * journal], [-journal, H + 5, cz - journal]),
        vert(3, 14, q.crank - 1, H + 6, cz),
      ),
      keyhole,
    )
    const motion = (): NonNullable<Geometry['motion']> => ({
      pivot: [0, 0, cz],
      axis: [0, 1, 0],
      initial: 0,
      drive: 2.5,
    })
    extras.push(
      { label: 'Screw auger', solid: rotor, motion: motion() },
      { label: 'Top bearing cap', solid: cap },
      { label: 'Keyed hand crank', solid: crank, motion: motion() },
    )
    anchor = [0, 0, cz - R - t / 2]
    spawn = [channel, feed + 5, cz + entryLength - d * 0.6]
    inlet = port([channel, feed + 6, cz + entryLength], [0, 0, -1])
    outlet = port([tip, dropY - 13, cz + dropZ], [1, 0, 0])
  }
  if (p.direction === -1) {
    body = c.keep(body.mirror([1, 0, 0]))
    for (const e of extras) {
      e.solid = c.keep(e.solid.mirror([1, 0, 0]))
      if (e.motion) {
        e.motion.pivot[0] *= -1
        if (e.motion.axis[2]) e.motion.axis[2] *= -1
        if (e.motion.axis[1]) e.motion.axis[1] *= -1
        for (const b of e.motion.boxes ?? []) b.at[0] *= -1
      }
    }
    for (const e of extras)
      for (const hull of e.motion?.hulls ?? [])
        for (let i = 0; i < hull.length; i += 3) hull[i] *= -1
    for (const port of [inlet, outlet, alternate])
      if (port) {
        port.pos = [-port.pos[0], port.pos[1], port.pos[2]] as V3
        port.dir[0] *= -1
      }
    spawn = [-spawn[0], spawn[1], spawn[2]]
    anchor[0] *= -1
  }
  return { body, anchor, spawn, inlet, outlet, alternate, extras }
}
