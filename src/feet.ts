import { sideLand, sideKeeper, sideFoot } from './sideGrip'
import { baseSites, address, noBase, type BaseSite } from './panels'
import type { Manifold } from 'manifold-3d'
import { gradeField, type FootStation, type Numbers, type Piece, type V3 } from './model'
import { hookShoe, type Extra, type tooling } from './mechanics'

type Tools = ReturnType<typeof tooling>
const degrees = Math.PI / 180
const round = (v: number) => Math.round(v * 1000) / 1000

const toWorld = (c: Tools, solid: Manifold, deg: number, at: V3) =>
  c.move(c.keep(solid.rotate([0, 0, deg])), at)

// The same upside-down T section is used on every interface. Its lower face is y=0.
function grip(c: Tools, length: number) {
  return c.union(
    c.box([length, 2, 8], [-length / 2, 0, -4]),
    c.box([length, 3.8, 4], [-length / 2, 1.8, -2]),
  )
}

// Local origin is the journal center, with the rail flange 6 mm above it.
function saddle(c: Tools, keyed: boolean) {
  const bed = c.box([10, 2.4, 11], [-5, 2.5, -5.5])
  const jaws = [-1, 1].map((s) =>
    c.union(
      c.box([10, 6.8, 1.5], [-5, 2.6, s > 0 ? 4.25 : -5.75]),
      c.box([10, 1.25, 3.35], [-5, 8.35, s > 0 ? 2.4 : -5.75]),
    ),
  )
  const axle = keyed ? c.box([4, 4, 6.7], [-2, -2, -11.2]) : c.tube(2.05, 6.7, [0, 0, -11.2])
  return c.union(
    bed,
    ...jaws,
    axle,
    c.tube(3.1, 1.2, [0, 0, -12.1]),
    c.box([7, 5.5, 5], [-3.5, -2, -5.5]),
  )
}

// Drive from the wider end until the flange is clamped against the upper lips.
function lockKey(c: Tools) {
  return c.profile(
    [
      [-14, 4.18],
      [-5, 4.9],
      [7, 5.38],
      [7, 6],
      [-14, 6],
    ],
    5,
    -2.5,
  )
}

const bars = [
  [0, 2.1, 1.4, 0.32],
  [1.1, 1.2, 0.32, 0.72],
  [1.1, 0.2, 0.32, 0.72],
  [0, -0.1, 1.4, 0.32],
  [-0.2, 0.2, 0.32, 0.72],
  [-0.2, 1.2, 0.32, 0.72],
  [0, 1.04, 1.32, 0.32],
]
const digits = [
  '012345',
  '12',
  '01643',
  '01623',
  '5612',
  '05623',
  '054632',
  '012',
  '0123456',
  '012356',
]
function stamp(c: Tools, value: string, x: number, y: number, z: number) {
  const cuts: Manifold[] = []
  for (const [i, d] of Array.from(value).entries()) {
    if (d === '-') {
      cuts.push(c.box([1.3, 0.32, 2], [x + i * 2, y + 1, z]))
      continue
    }
    if (d === '.') {
      cuts.push(c.box([0.45, 0.45, 2], [x + i * 2, y, z]))
      continue
    }
    for (const n of digits[Number(d)] ?? '') {
      const [dx, dy, w, h] = bars[Number(n)]
      cuts.push(c.box([w, h, 2], [x + i * 2 + dx, y + dy, z]))
    }
  }
  return c.union(...cuts)
}

export function mountUniversal(
  c: Tools,
  p: Piece,
  h: Numbers,
  body: Manifold,
  anchor: V3,
  lowerBy = 0,
  moving: Manifold[] = [],
) {
  const straight = p.kind === 'straight',
    heavy = p.kind === 'lift' || p.kind === 'funnel'
  const side = h.sideGrip === 1 && h.inlineFeet === 1
  const inline = h.inlineFeet === 1
  const baseRise = inline ? -4 : 10
  const requested = (p.shape.grade ?? gradeField.initial) * degrees
  const length = p.shape.length,
    nominal = straight ? length * (side ? 1 : Math.cos(requested)) : 0
  const compact = straight ? nominal < 94 : !heavy
  const flatSpan = straight
    ? compact
      ? Math.min(side ? 24 : 32, Math.floor(nominal - 16))
      : Math.min(120, 40 * Math.floor((nominal - 14) / 40))
    : heavy
      ? 48
      : 24
  const rise = straight
    ? Math.round(flatSpan * (side ? Math.sin(requested) : Math.tan(requested)))
    : 0
  const theta = straight
      ? -p.direction * (side ? Math.asin(rise / flatSpan) : Math.atan2(rise, flatSpan))
      : 0,
    cos = Math.cos(theta)
  const span = side && straight ? flatSpan * cos : flatSpan
  const land = side
    ? sideLand(c, p, body, anchor, flatSpan, moving, 8 + h.hookFit + 4.9, h.thickness)
    : null
  const midX = straight ? (p.direction * length * cos) / 2 : (land?.x ?? anchor[0])
  const depth = land?.z ?? (straight ? p.shape.offset : anchor[2])
  if (side && depth < 8.1)
    throw Error(
      'Wall-side clip needs ' +
        (8.1 - depth).toFixed(1) +
        ' mm more wall offset for its retaining head.',
    )
  if (!side && depth < 24)
    throw Error('Universal feet need at least 24 mm of wall offset at the grip.')
  // Keep the jaws below the neighboring body. The narrow web is attached only at its structural anchor.
  let railY = straight
    ? -h.thickness - 5.4
    : Math.min(anchor[1] - h.thickness - 9, body.boundingBox().min[1] - 5.5)
  if (inline && !side && !straight) {
    // Support the local structural anchor. A spiral or a funnel can extend far
    // below that anchor elsewhere without forcing its foot under the entire part.
    railY = anchor[1] - h.thickness - 8
    const envelope = c.box([span + 16, 15, 19], [midX - span / 2 - 8, -11, depth - 13])
    const lowerLimit = body.boundingBox().min[1] - 5.5
    while (
      railY > lowerLimit &&
      c.keep(body.intersect(c.move(envelope, [0, railY, 0]))).volume() > 0.01
    )
      railY = Math.max(lowerLimit, railY - 2)
  }
  const axisY = land?.y ?? railY - 6
  const midFloor = straight ? (-Math.abs(Math.sin(theta)) * length) / 2 : 0
  const supportX = midX - (side && straight ? axisY * Math.sin(theta) : 0)
  const leftX = supportX - span / 2,
    rightX = supportX + span / 2
  const pivotY = (x: number) => midFloor + axisY / cos + (x - midX) * Math.tan(theta)
  const lowest = p.y + Math.min(pivotY(leftX), pivotY(rightX))
  const targetY = lowest - baseRise - lowerBy
  // Prefer one level row. At a seam the two independent bases may use different panels.
  const extent = compact ? 0 : straight ? span : 80
  function candidates(index: number) {
    const targetX = p.x + midX + (index - 0.5) * extent
    const pivots = compact ? [leftX, rightX] : [index ? rightX : leftX]
    return baseSites(h, targetX, targetY)
      .filter(
        (site) =>
          (inline || site.y <= targetY + 0.001) &&
          pivots.every((x) => Math.abs(p.x + x - site.x) <= 62),
      )
      .map((site) => ({
        site,
        cost: Math.abs(targetY - site.y) * 1000 + Math.abs(site.x - targetX),
      }))
      .sort((a, b) => a.cost - b.cost || b.site.x - a.site.x)
  }
  const left = candidates(0),
    right = compact ? left : candidates(1)
  let pair: BaseSite[] | undefined,
    best = Infinity
  for (const a of left)
    for (const b of compact ? [a] : right) {
      if (
        !compact &&
        (a.site.x >= b.site.x ||
          (Math.abs(a.site.x - b.site.x) < 49 && Math.abs(a.site.y - b.site.y) < 25))
      )
        continue
      const cost = a.cost + b.cost + (inline ? Math.abs(a.site.y - b.site.y) * 3000 : 0)
      if (cost < best) {
        best = cost
        pair = [a.site, b.site]
      }
    }
  if (!pair)
    return noBase(
      h,
      p.x + midX + (!left.length ? -extent / 2 : !right.length ? extent / 2 : 0),
      targetY,
    )
  const slotY = pair[0].y
  // The straight is a rigid body. Round both supports together to preserve the achieved slope.
  const lift = straight ? Math.round(lowest - slotY - baseRise) - (lowest - slotY - baseRise) : 0
  const stations: FootStation[] = [leftX, rightX].map((x, i) => {
    const y = pivotY(x) + lift,
      site = pair![i],
      baseX = site.x
    return {
      pivot: [x, y, depth],
      base: address(site),
      height: round(p.y + y - site.y - baseRise),
      compact,
      slots: [
        [baseX - 20 - p.x, site.y - p.y, 0],
        [baseX + 20 - p.x, site.y - p.y, 0],
      ],
      fixed: !straight || i === (side && p.direction === -1 ? 1 : 0),
    }
  })
  // Reversible end relief keeps the running surface continuous when the next piece is level.
  // This fixed bevel is identical in every print, including rails mounted uphill.
  if (straight) {
    const top = h.marble + 2,
      bottom = h.thickness + 1,
      relief = Math.tan(26 * degrees)
    const limit = c.profile(
      [
        [0, 0],
        [bottom * relief, -bottom],
        [length - bottom * relief, -bottom],
        [length, 0],
        [length - top * relief, top],
        [top * relief, top],
      ],
      h.marble + h.clearance + 2 * h.thickness + 4,
      p.shape.offset - (h.marble + h.clearance) / 2 - h.thickness - 2,
    )
    body = c.keep(body.intersect(limit))
  }
  let canonical: Manifold
  if (land) {
    canonical = c.union(body, ...land.features)
  } else if (straight) {
    canonical = c.union(body, c.move(grip(c, length - 6), [length / 2, railY, depth]))
  } else {
    const rail = c.move(grip(c, span + 16), [midX, railY, depth])
    if (heavy) {
      // Carry each keyed seat into the rigid rim or base on its own rib.
      const funnel = p.kind === 'funnel'
      const radius = funnel ? p.shape.mouth / 2 : h.marble * 0.82 + 3 + p.shape.bearing
      const center = p.shape.offset + radius
      const dx = Math.min(20, 0.5 * radius)
      const innerDepth = funnel
        ? center - Math.sqrt((radius + h.thickness / 2) ** 2 - dx ** 2)
        : center - radius * 0.5
      const braces = [-1, 1].map((s) => {
        const shoe = c.box([7, 2, 3.8], [midX + (s * span) / 2 - 3.5, railY + 5, depth - 1.9])
        const contact = c.box(
          [4, 3.8, 2.4],
          [midX + s * dx - 2, funnel ? h.marble * 0.15 : -h.thickness - 3, innerDepth - 1.6],
        )
        return c.keep(c.union(shoe, contact).hull())
      })
      canonical = c.union(body, rail, ...braces)
    } else {
      const web = c.box(
        [8, anchor[1] - h.thickness + 0.7 - (railY + 5), 4],
        [midX - 4, railY + 5, depth - 2],
      )
      canonical = c.union(body, rail, web)
    }
  }
  const tx = straight ? midX - (length * cos) / 2 : 0,
    ty = straight ? midFloor + lift - (length * Math.sin(theta)) / 2 : 0
  const orient = (s: Manifold) => toWorld(c, s, theta / degrees, [tx, ty, 0])
  const map = (v: V3): V3 => [
    tx + v[0] * cos - v[1] * Math.sin(theta),
    ty + v[0] * Math.sin(theta) + v[1] * cos,
    v[2],
  ]
  const extra: Extra[] = []
  const add = (label: string, key: string, raw: Manifold, at: V3, angle = 0) => {
    extra.push({
      wallHardware: true,
      solid: toWorld(c, raw, angle, at),
      printSolid: raw,
      componentKey: key,
      label,
    })
  }
  const keyed = !straight && !inline,
    clip = side ? sideKeeper(c) : saddle(c, keyed),
    key = lockKey(c)
  for (const group of compact ? [stations] : stations.map((s) => [s])) {
    const base = group[0].slots[0],
      x0 = base[0] + 20,
      y0 = base[1]
    const shoe = hookShoe(c, h, 0, 0, inline, side)
    add(
      side ? 'Low-profile twin-seat base' : inline ? 'Twin-seat wall base' : 'Two-hook wall base',
      (side ? 'side-hooks:' : inline ? 'inline-hooks:' : 'hooks:') + h.panel + ':' + h.hookFit,
      shoe.bracket,
      [x0, y0, 0],
    )
    let foot = shoe.socket
    const params: number[] = []
    for (const [index, s] of group.entries()) {
      // The same 17 mm high base has two identical vertical shoes. Adjacent
      // feet share the base. Long rails use one shoe on each independent base.
      const seatX = inline ? (compact ? (index ? 12 : -12) : s.pivot[0] - x0 > 0.01 ? 12 : -12) : 0
      const x = round(s.pivot[0] - x0 - seatX),
        y = baseRise + s.height
      if (Math.abs(x + seatX) > 62.001)
        throw Error('Move the element closer to an available pair of slots.')
      if (side) {
        s.seat = { side: seatX < 0 ? 'left' : 'right', offset: x }
        const mark = c.keep(
          stamp(c, String(Number(s.height.toFixed(1))), 0, 0, 0).rotate([0, 0, 90]),
        )
        const marked = c.cut(shoe.socket, c.move(mark, [-8, -9, 1.4 + h.hookFit]))
        const raw = sideFoot(c, marked, x, y, depth, s.fixed, h.hookFit)
        const label = s.fixed ? 'Locating foot' : 'Sliding foot'
        add(
          label + ' ' + s.height + ' mm · reach ' + round(depth) + ' mm · X ' + x + ' mm',
          JSON.stringify(['side-foot', h.hookFit, x, s.height, depth, s.fixed]),
          raw,
          [x0 + seatX, y0, 0],
        )
        add('Top-release keeper', 'side-keeper', clip, s.pivot)
        continue
      }
      const plateZ = depth - 10.6
      const socketFront = 11 + h.hookFit
      const pad = c.box([8, 6, 2.4], [-4, -6, socketFront - 0.4])
      const end = c.box([8, 5, 3], [x - 4, y - 8, plateZ])
      const heel = inline
        ? c.box([8, 4, 1.6], [x / 2 - 4, Math.min(-8, y - 9), (socketFront + plateZ) / 2 - 0.4])
        : pad
      const root = inline ? c.box([8, 4, 1.6], [-4, -10, socketFront - 0.4]) : pad
      const arm = inline
        ? c.union(c.keep(c.union(root, heel).hull()), c.keep(c.union(heel, end).hull()))
        : c.keep(c.union(pad, end).hull())
      const journal = c.union(
        c.box([8, 8, 4.3], [x - 4, y - 7, plateZ]),
        c.tube(4, 4.3, [x, y, plateZ]),
      )
      const opening = keyed
        ? c.box([4.55, 7, 5.3], [x - 2.275, y - 2.275, plateZ - 0.5])
        : c.union(
            c.tube(2.32, 5.3, [x, y, plateZ - 0.5]),
            c.box([3.85, 5, 5.3], [x - 1.925, y, plateZ - 0.5]),
          )
      let riser = inline
        ? c.cut(
            c.union(arm, journal),
            c.union(
              opening,
              c.tube(3.45, 1.9, [x, y, plateZ - 1.95]),
              c.box([6.9, 8, 1.9], [x - 3.45, y, plateZ - 1.95]),
            ),
          )
        : c.union(arm, c.cut(journal, opening))
      if (compact && !inline) {
        // Two independent risers fit keyed, upward-facing sockets on the shared carrier.
        const dockX = x,
          dockZ = 15 + h.hookFit,
          dockY = -16
        const dock = c.box([10, 8, 7], [dockX - 5, dockY - 8, dockZ])
        const tie = c.union(
          c.keep(c.union(pad, c.box([8, 4, 2], [-4, dockY - 10, socketFront - 0.4])).hull()),
          c.box([Math.abs(x) + 7, 4, 10], [Math.min(0, x) - 3.5, dockY - 10, socketFront - 0.4]),
        )
        const mortise = c.box([5.6, 6.6, 4.6], [dockX - 2.8, dockY - 6.4, dockZ + 1.2])
        foot = c.cut(c.union(foot, tie, dock), mortise)
        const stem = c.box([5, 6.1, 4], [dockX - 2.5, dockY - 6, dockZ + 1.5])
        const shoulder = c.box([8, 3, 6], [dockX - 4, dockY, dockZ + 0.5])
        const strut = c.keep(c.union(shoulder, end).hull())
        riser = c.union(stem, strut, c.cut(journal, opening))
      }
      // A recessed height marking on the front of the arm, beneath the bearing.
      const text = String(Number(s.height.toFixed(1)))
      const tag = c.box([Math.max(9, text.length * 2 + 2), 4, 2], [x - 4.5, y - 9, plateZ + 2])
      riser = c.cut(c.union(riser, tag), stamp(c, text, x - 3.5, y - 8.6, plateZ + 3.55))
      if (inline) {
        s.seat = { side: seatX < 0 ? 'left' : 'right', offset: x }
        const raw = c.union(shoe.socket, riser)
        add(
          'Row foot ' + s.height + ' mm · reach ' + round(depth) + ' mm · X ' + x + ' mm',
          JSON.stringify(['row-foot', h.hookFit, depth, x, s.height]),
          raw,
          [x0 + seatX, y0, 0],
        )
      } else if (compact) {
        const raw = c.move(riser, [-x, 0, 0])
        add(
          'Twin carrier riser ' + s.height + ' mm · reach ' + round(depth) + ' mm',
          JSON.stringify(['riser', keyed, h.hookFit, depth, s.height]),
          raw,
          [x0 + x, y0, 0],
        )
      } else foot = c.union(foot, riser)
      params.push(x, s.height)
      add(
        inline ? 'Universal grip clip' : keyed ? 'Keyed grip clip' : 'Tilting grip clip',
        'clip:' + keyed,
        clip,
        s.pivot,
        theta / degrees,
      )
      if (s.fixed) add('Grip locking wedge', 'grip-key', key, s.pivot, theta / degrees)
    }
    if (inline) continue
    const heights = group.map((s) => s.height).join(' / ')
    add(
      compact ? 'Compact twin carrier' : 'Foot ' + heights + ' mm · reach ' + round(depth) + ' mm',
      compact
        ? JSON.stringify(['carrier', h.hookFit, ...params.filter((_, i) => i % 2 === 0)])
        : JSON.stringify(['foot', h.hookFit, depth, keyed, ...params]),
      foot,
      [x0, y0, 0],
    )
  }
  return {
    solid: straight ? orient(canonical) : canonical,
    printSolid: canonical,
    stations,
    extras: extra,
    map,
    angle: theta / degrees,
  }
}
