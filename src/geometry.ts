import type { Manifold, ManifoldToplevel } from 'manifold-3d'
import { ShapeUtils, Vector2 } from 'three'
import { mechanism, skadisMount, tooling, type Extra } from './mechanics'
import {
  universalFeet,
  requireDirectHooks,
  settingsFor,
  type Piece,
  type Numbers,
  type V3,
  type Geometry,
  type Port,
} from './model'

import { mountDirect } from './directMount'
import { mountUniversal } from './feet'
import { racePart } from './raceParts'

export function generate(api: ManifoldToplevel, p: Piece, settings: Numbers) {
  requireDirectHooks(settingsFor(p, settings))
  return generateForMount(api, p, settings)
}

export function generateForMount(api: ManifoldToplevel, p: Piece, settings: Numbers): Geometry {
  for (const lowerBy of [0, 20, 40]) {
    try {
      return generateOnRow(api, p, settings, lowerBy)
    } catch (error) {
      if (
        !(error instanceof MountOverlap) ||
        lowerBy === 40 ||
        (settings.directHooks && p.kind === 'straight')
      )
        throw error
    }
  }
  throw Error('No clear mounting row.')
}
class MountOverlap extends Error {}
function generateOnRow(
  api: ManifoldToplevel,
  p: Piece,
  settings: Numbers,
  lowerBy: number,
): Geometry {
  const h = settingsFor(p, settings),
    q = p.shape,
    t = h.thickness,
    inner = h.marble + h.clearance,
    half = inner / 2
  if (t < 2 * h.nozzle) throw Error('Wall thickness must allow at least two nozzle widths.')
  if (!h.skadis && h.count > 1 && h.spacing < h.magnet + h.fit + t)
    throw Error('Increase magnet spacing to leave material between pockets.')
  const held: Manifold[] = []
  const keep = (m: Manifold) => {
    held.push(m)
    return m
  }
  const move = (m: Manifold, v: V3) => keep(m.translate(v))
  const box = (size: V3, at: V3) => move(keep(api.Manifold.cube(size)), at)
  const cyl = (r: number, height: number, x: number, y: number, z: number) =>
    move(keep(api.Manifold.cylinder(height, r, r, 48)), [x, y, z])
  const flat = universalFeet(h) && p.kind === 'straight'
  const dir = flat ? 1 : p.direction,
    depthSign = p.inward ? -1 : 1,
    off = q.offset
  const path = (u: number): V3 => {
    const a = Math.PI * u
    let x = q.length * u,
      y = flat ? 0 : -q.fall * u,
      z = off
    switch (p.kind) {
      case 'loop': {
        const shift = inner + 2 * t + q.separation
        if (u <= 1 / 3) {
          const f = u * 3
          x = q.lead * f
          y = q.drop * ((1 - f) ** 2 - 1)
        } else if (u < 5 / 6) {
          const f = (u - 1 / 3) * 2,
            angle = 2 * Math.PI * f
          x = q.lead + q.radius * Math.sin(angle)
          y = -q.drop + q.radius * (1 - Math.cos(angle))
          const blend = Math.max(0, Math.min(1, (f - 0.12) / 0.76))
          z += shift * blend ** 2 * (3 - 2 * blend)
        } else {
          const f = (u - 5 / 6) * 6
          x = q.lead + (q.radius + 26) * f
          y = -q.drop - 6 * f * f * (3 - 2 * f)
          z += shift
        }
        break
      }
      case 'turn':
        x = q.radius * Math.sin(a)
        z += depthSign * q.radius * (1 - Math.cos(a))
        break
      case 'spiral': {
        const b = 2 * a * q.turns
        x = q.radius * Math.sin(b)
        z += depthSign * q.radius * (1 - Math.cos(b))
        y = -q.pitch * q.turns * u
        break
      }
      case 'valley':
        y -= q.dip * Math.sin(a) ** 2
        break
      case 'laneshift':
        z += depthSign * q.shift * u * u * (3 - 2 * u)
        break
      case 'wave':
        y += q.amplitude * Math.sin(2 * a * q.cycles) * Math.sin(a) ** 2
        break
      case 'stairs': {
        const step = Math.min(q.steps - 1, Math.floor(u * q.steps)),
          phase = u * q.steps - step
        x = u * q.steps * q.tread
        y = -q.rise * (step + 0.12 * phase + 0.88 * Math.max(0, (phase - 0.94) / 0.06))
        break
      }
      case 'bridge': {
        const blend = Math.min(1, (Math.min(u, 1 - u) * 2 * q.length) / (q.length - q.span))
        z += q.stand * blend * blend * (3 - 2 * blend)
        break
      }
      case 'zigzag':
        z += (q.amplitude * (1 - Math.cos(2 * a * q.cycles))) / 2
        break
      case 'drop':
        y = -q.fall * (0.2 * u + 0.8 * u * u)
        break
    }
    return [dir * x, y, z]
  }
  const tangent = (u: number): V3 => {
    const a = path(Math.max(0, u - 0.00001)),
      b = path(Math.min(1, u + 0.00001)),
      l = Math.hypot(b[0] - a[0], b[2] - a[2])
    return [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l]
  }
  const port = (pos: V3, d: V3, mode: Port['mode'] = 'track', width = inner): Port => ({
    pos,
    dir: d,
    mode,
    width,
  })
  let inlet: Port | undefined,
    outlet: Port | undefined,
    alternate: Port | undefined,
    spawn: V3,
    target: V3,
    anchor: V3
  const c = tooling(api, keep),
    extras: Extra[] = []
  const parts: Manifold[] = []
  try {
    if (['gridgate', 'pegmaze', 'finishflag'].includes(p.kind)) {
      const m = racePart(c, p, h)
      parts.push(m.body)
      extras.push(...m.extras)
      ;({ inlet, outlet, spawn, anchor, target } = m)
    } else if (['turnout', 'bucket', 'lift', 'wheel', 'letters'].includes(p.kind)) {
      const m = mechanism(c, p, h)
      parts.push(m.body)
      extras.push(...m.extras)
      ;({ inlet, outlet, alternate, spawn, anchor } = m)
      target = outlet.pos
    } else if (p.kind === 'funnel') {
      if (q.outlet < inner)
        throw Error('Outlet diameter must clear the marble and its running allowance.')
      if (q.mouth < q.outlet + 2 * t + 8)
        throw Error('Increase the mouth diameter to leave a sloping bowl.')
      const r = q.mouth / 2,
        small = q.outlet / 2,
        center = off + r,
        lip = h.marble * 0.55
      const bowl = keep(
        api.Manifold.revolve(
          [
            [small, -q.height - 5],
            [small + t, -q.height - 5],
            [small + t, -q.height],
            [r + t, -t],
            [r + t, lip],
            [r, lip],
            [r, 0],
            [small, -q.height + t],
          ],
          96,
        ),
      )
      parts.push(move(keep(bowl.rotate([-90, 0, 0])), [0, 0, center]))
      anchor = [0, t + lip / 2, off - t / 2]
      inlet = port([-dir * (r - half - 1), lip, center], [0, -1, 0], 'vertical', q.mouth)
      outlet = port([0, -q.height - 5, center], [0, -1, 0], 'vertical', q.outlet)
      spawn = inlet.pos
      target = outlet.pos
    } else {
      if ((p.kind === 'start' || p.kind === 'catch') && q.width < inner)
        throw Error('Mouth width must clear the marble and its running allowance.')
      if (p.kind === 'spiral' && q.pitch < h.marble + 2 * t + h.clearance)
        throw Error('Increase spiral pitch for marble headroom.')
      if ((p.kind === 'turn' || p.kind === 'spiral') && q.radius <= half + t + 2)
        throw Error('Increase the turn radius to clear the inside wall.')
      if (
        p.kind === 'zigzag' &&
        q.length ** 2 / (2 * Math.PI ** 2 * q.amplitude * q.cycles ** 2) <= half + t
      )
        throw Error('The bends overlap. Increase length or reduce bend depth or count.')
      if (p.kind === 'race' && (q.lanes < inner || q.width < q.lanes + inner))
        throw Error('Increase entry spacing or bowl width to fit two marbles.')
      if (p.kind === 'bridge' && q.length - q.span < 2 * Math.sqrt(6 * q.stand * (half + t)))
        throw Error(
          'Increase bridge length or shorten the clear span to leave room for curved approaches.',
        )
      const n =
        p.kind === 'loop'
          ? 288
          : p.kind === 'stairs'
            ? q.steps * 20
            : ['bridge', 'race', 'valley', 'laneshift'].includes(p.kind)
              ? 80
              : p.kind === 'spiral'
                ? Math.ceil(q.turns * 80)
                : p.kind === 'turn'
                  ? 60
                  : p.kind === 'wave' || p.kind === 'zigzag'
                    ? 80
                    : 32
      const verts: number[] = [],
        tri: number[] = []
      let section: Vector2[] = []
      for (let j = 0; j <= n; j++) {
        const u =
            p.kind === 'stairs' && j % 20 === 19 ? (Math.floor(j / 20) + 0.94) / q.steps : j / n,
          c = path(u),
          d = tangent(u),
          nx = -d[2],
          nz = d[0]
        const extra = p.kind === 'start' ? (1 - u) ** 1.5 : p.kind === 'catch' ? u : 0
        const w =
          p.kind === 'race'
            ? half +
              (q.lanes / 2) * (1 - u) +
              (q.width / 2 - half - q.lanes / 4) * Math.sin(Math.PI * u) ** 2
            : half + (q.width ? (q.width / 2 - half) * extra : 0)
        const height =
          p.kind === 'stairs'
            ? q.side
            : h.marble * (p.kind === 'turn' || p.kind === 'spiral' ? 1.0 : 0.73)
        const bevel = Math.min(2, w / 4)
        const bank = p.kind === 'race' ? q.bank * Math.sin(Math.PI * u) ** 2 : 0
        section = [
          [-w - t, -t],
          [w + t, -t],
          [w + t, height + bank],
          [w, height + bank],
          [w, bevel + bank],
          [w - bevel - bank * 0.7, 0],
          [-w + bevel + bank * 0.7, 0],
          [-w, bevel + bank],
          [-w, height + bank],
          [-w - t, height + bank],
        ].map(([x, y]) => new Vector2(x, y))
        if (p.kind === 'loop') {
          // Keep the trough open toward the center of the loop, including at the crown.
          const prev = path(Math.max(0, u - 1e-6)),
            next = path(Math.min(1, u + 1e-6))
          const dx = (next[0] - prev[0]) * dir,
            dy = j === 0 || j === n ? 0 : next[1] - prev[1],
            l = Math.hypot(dx, dy)
          for (const v of section)
            verts.push(c[0] - ((dir * dy) / l) * v.y, c[1] + (dx / l) * v.y, c[2] + v.x)
        } else section.forEach((v) => verts.push(c[0] + nx * v.x, c[1] + v.y, c[2] + nz * v.x))
        if (j)
          for (let k = 0; k < section.length; k++) {
            const a = (j - 1) * section.length + k,
              b = (j - 1) * section.length + ((k + 1) % section.length),
              c = a + section.length,
              d = b + section.length
            tri.push(a, b, d, a, d, c)
          }
      }
      const last = n * section.length
      for (const [a, b, c] of ShapeUtils.triangulateShape(section, []))
        tri.push(c, b, a, last + a, last + b, last + c)
      // Orient the swept boundary consistently in the wall coordinate frame.
      let volume6 = 0
      for (let i = 0; i < tri.length; i += 3) {
        const a = tri[i] * 3,
          b = tri[i + 1] * 3,
          c = tri[i + 2] * 3
        volume6 +=
          verts[a] * (verts[b + 1] * verts[c + 2] - verts[b + 2] * verts[c + 1]) +
          verts[a + 1] * (verts[b + 2] * verts[c] - verts[b] * verts[c + 2]) +
          verts[a + 2] * (verts[b] * verts[c + 1] - verts[b + 1] * verts[c])
      }
      if (volume6 < 0)
        for (let i = 0; i < tri.length; i += 3) [tri[i], tri[i + 1]] = [tri[i + 1], tri[i]]
      const mesh = new api.Mesh({
        numProp: 3,
        vertProperties: new Float32Array(verts),
        triVerts: new Uint32Array(tri),
      })
      parts.push(keep(new api.Manifold(mesh)))
      if (p.kind === 'tunnel') {
        // Each arch is open below so that the track floor is continuous through it.
        const crown = inner + q.headroom
        const roof = keep(
          api.Manifold.extrude(
            [
              [
                [-half - t, 0],
                [-half, 0],
                [-half, crown],
                [0, crown + half * 0.6],
                [half, crown],
                [half, 0],
                [half + t, 0],
                [half + t, crown + t],
                [0, crown + half * 0.6 + t],
                [-half - t, crown + t],
              ],
            ],
            q.rib,
          ),
        )
        const rotated = keep(roof.rotate([0, 90, 0]))
        const arch = keep(
          rotated.warp((v) => {
            v[0] -= q.rib / 2
            v[1] -= (dir * v[0] * q.fall) / q.length
          }),
        )
        for (let i = 0; i < q.arches; i++) {
          const u = (i + 0.5) / q.arches
          const [x, y, z] = path(u)
          parts.push(move(arch, [x, y, z]))
        }
      }
      if (p.kind === 'race') {
        const [x, y, z] = path(0.34)
        const post = keep(
          api.Manifold.cylinder(h.marble * 0.5, h.marble * 0.28, h.marble * 0.2, 32).rotate([
            -90, 0, 0,
          ]),
        )
        parts.push(move(post, [x, y - t * 0.6, z + q.lanes * 0.5 + half * 0.7]))
      }
      if (p.kind === 'start' || p.kind === 'catch') {
        const end = path(p.kind === 'start' ? 0 : 1),
          back = p.kind === 'start' ? -dir : dir
        parts.push(
          box(
            [t + 0.3, h.marble * 1.1 + t, q.width + 2 * t],
            [end[0] + (back < 0 ? -t : -0.3), end[1] - t, end[2] - q.width / 2 - t],
          ),
        )
      }
      anchor = path(
        p.kind === 'loop'
          ? 1 / 3
          : p.kind === 'spiral'
            ? 0.98
            : p.kind === 'bridge'
              ? 0.1
              : p.kind === 'stairs'
                ? 0.45
                : 0.5,
      )
      if (p.kind !== 'start') inlet = port(path(0), tangent(0))
      if (p.kind !== 'catch') outlet = port(path(1), tangent(1))
      if (p.kind === 'race' && inlet) inlet.width = inner + q.lanes
      spawn = path(p.kind === 'start' ? Math.min(0.35, (h.marble / 2 + 2) / q.length) : 0)
      if (p.kind === 'loop') spawn = path(0.035)
      target = path(p.kind === 'catch' ? 0.78 : 1)
    }
    const body = keep(api.Manifold.union(parts))
    if (body.boundingBox().min[2] < 1)
      throw Error('Track intersects the wall. Increase wall offset or reverse the bend.')
    const pocket = (h.magnet + h.fit) / 2,
      padR = pocket + t,
      plate = h.magnetDepth + t,
      span = (h.count - 1) * h.spacing
    const [ax, ay, az] = anchor,
      py = ay - t - padR / 2
    const mounts: Manifold[] = [body]
    let legacyBase: Geometry['legacyBase']
    let solid: Manifold
    let mounting: ReturnType<typeof mountUniversal> | undefined
    if (universalFeet(h)) {
      mounting = h.directHooks
        ? mountDirect(c, p, h, body, anchor, lowerBy)
        : mountUniversal(
            c,
            p,
            h,
            body,
            anchor,
            lowerBy,
            extras.map((e) => e.solid),
          )
      solid = mounting.solid
      extras.push(...mounting.extras)
      if (flat) {
        const first = mounting.map([0, 0, off]),
          last = mounting.map([q.length, 0, off])
        const delta = last.map((v, i) => ((v - first[i]) * p.direction) / q.length) as V3
        inlet = port(p.direction === 1 ? first : last, delta)
        outlet = port(p.direction === 1 ? last : first, delta)
        spawn = inlet.pos.map((v, i) => v + delta[i] * (h.marble / 2 + 1)) as V3
        target = outlet.pos
      }
    } else if (h.skadis) {
      const mount = skadisMount(c, p, h, anchor)
      legacyBase = mount.base
      solid = c.union(body, mount.receiver)
      if (c.keep(solid.intersect(mount.bracket)).volume() > 0.05)
        throw Error('Increase wall offset to clear the detachable bracket.')
      extras.push({ wallHardware: true, solid: mount.bracket, label: 'SKÅDIS two-hook bracket' })
    } else {
      if (span > 0) mounts.push(box([span, 2 * padR, plate], [ax - span / 2, py - padR, 0]))
      mounts.push(cyl(padR, plate, ax - span / 2, py, 0))
      if (span > 0) mounts.push(cyl(padR, plate, ax + span / 2, py, 0))
      const ribWidth = Math.min(2 * padR, 10)
      mounts.push(
        box(
          [ribWidth, padR + 0.7, Math.max(az + 0.5, plate)],
          [ax - ribWidth / 2, ay - t - padR, 0],
        ),
      )
      const holes = Array.from({ length: h.count }, (_, i) =>
        cyl(pocket, h.magnetDepth + 0.15, ax - span / 2 + i * h.spacing, py, -0.15),
      )
      solid = keep(keep(api.Manifold.union(mounts)).subtract(keep(api.Manifold.union(holes))))
    }
    const snapshot = (s: Manifold): Geometry => {
      const mesh = s.getMesh(),
        bounds = s.boundingBox()
      return {
        vertices: mesh.vertProperties.slice(),
        indices: mesh.triVerts.slice(),
        min: bounds.min,
        max: bounds.max,
        inlet,
        outlet,
        alternate,
        spawn,
        target,
        volume: s.volume(),
      }
    }
    const components: Extra[] = [
      {
        label: 'Track body',
        solid,
        printSolid: mounting?.printSolid,
        printFace:
          mounting && p.kind === 'funnel'
            ? 'top'
            : flat && (h.sideGrip || h.directHooks)
              ? 'bottom'
              : undefined,
        componentKey: mounting
          ? flat
            ? h.directHooks
              ? JSON.stringify(['direct-straight', q.length, q.offset, h.marble, h.clearance, t])
              : JSON.stringify([h.sideGrip ? 'side-straight' : 'straight', q.length, inner, t])
            : JSON.stringify([
                ...(h.directHooks ? ['v6', p.x, p.y, mounting.stations.map((s) => s.slots)] : []),
                h.sideGrip ?? 0,
                p.kind,
                p.direction,
                p.inward,
                q,
                h.marble,
                h.clearance,
                t,
              ])
          : undefined,
      },
      ...extras,
    ]
    if (mounting && h.inlineFeet) {
      const boxes = components.map((e) => e.solid.boundingBox())
      for (let i = 0; i < components.length; i++)
        for (let j = 0; j < i; j++) {
          const a = components[i],
            b = components[j]
          if (!a.wallHardware && !b.wallHardware) continue
          if (
            boxes[i].min.some(
              (n, k) => n >= boxes[j].max[k] - 0.02 || boxes[j].min[k] >= boxes[i].max[k] - 0.02,
            )
          )
            continue
          if (keep(a.solid.intersect(b.solid)).volume() > 0.5)
            throw new MountOverlap(
              a.label +
                ' overlaps ' +
                b.label +
                (flat && h.directHooks
                  ? '. Reduce the difference between the two hook heights.'
                  : '. Move the element to another slot row or increase its wall offset.'),
            )
        }
    }
    if (mounting && h.sideGrip) {
      // After both keepers are removed the entire element lifts straight up.
      // Test intermediate poses too: an arm can clear the seated track yet
      // obstruct its release. A lower slot row may clear the same element.
      const fixed = c.union(
        ...components
          .filter((e) => e.wallHardware && e.label !== 'Top-release keeper')
          .map((e) => e.solid),
      )
      const removable = c.union(...components.filter((e) => !e.wallHardware).map((e) => e.solid))
      for (const lift of [2, 4, 6, 8, 10]) {
        const lifted = c.move(removable, [0, lift, 0])
        if (c.keep(lifted.intersect(fixed)).volume() > 0.5)
          throw new MountOverlap(
            'The wall-side foot obstructs removal at ' +
              lift +
              ' mm lift. Move the element or increase the wall offset.',
          )
      }
    }
    for (const entry of components) {
      const shells = entry.solid.decompose()
      shells.forEach(keep)
      if (entry.solid.status() !== 'NoError')
        throw Error(
          entry.label +
            ' could not be generated (' +
            entry.solid.status() +
            '). Adjust dimensions or wall offset.',
        )
      if (shells.length !== 1 || entry.solid.volume() <= 0)
        throw Error(
          entry.label + ' has ' + shells.length + ' shells. Adjust dimensions or wall offset.',
        )
    }
    if (!extras.length) return snapshot(solid)
    const combined = snapshot(keep(api.Manifold.compose(components.map((e) => e.solid))))
    combined.parts = components.map((e) => ({
      ...snapshot(e.solid),
      label: e.label,
      motion: e.motion,
      wallHardware: e.wallHardware,
      printFace: e.printFace,
      componentKey: e.componentKey,
      printGeometry: e.printSolid ? snapshot(e.printSolid) : undefined,
    }))
    combined.legacyBase = legacyBase
    combined.stations = mounting?.stations
    combined.incline = flat ? Math.abs(mounting!.angle) : undefined
    return combined
  } finally {
    for (const solid of held.reverse()) solid.delete()
  }
}
