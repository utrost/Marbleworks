import {
  gradeField,
  hookHeightField,
  validHookHeight,
  type Geometry,
  type Numbers,
  type Piece,
  type Project,
  type V3,
} from './model'
import { directPair } from './panels'
import { ledge, slotDatum } from './directHook'

export function hookLayout(p: Piece) {
  const straight = p.kind === 'straight'
  const length = p.shape.length
  const span = straight ? Math.max(40, Math.min(120, 40 * Math.floor((length - 12) / 40))) : 40
  const outlet = p.shape.hookOutlet ?? 0
  // Older projects specify only an angle. Resolve it onto the available hook grid.
  const legacyRise = Math.round(
    span * Math.tan(((p.shape.grade ?? gradeField.initial) * Math.PI) / 180),
  )
  const inlet = straight
    ? (p.shape.hookInlet ?? Math.min(hookHeightField.max, outlet + legacyRise))
    : outlet
  if (!validHookHeight(inlet) || !validHookHeight(outlet))
    throw Error('V6 hook heights must be whole millimetres from 0 to 15.')
  const rise = inlet - outlet
  const angle = -p.direction * Math.atan2(rise, span)
  const centerX = straight ? (p.direction * length * Math.cos(angle)) / 2 : 0
  const centerDrop = straight ? (length * rise) / Math.hypot(span, rise) / 2 : 0
  const rowOffset = slotDatum - ledge - outlet - rise / 2 - centerDrop - (straight ? 2 : 0)
  return { inlet, outlet, span, angle, centerX, rowOffset }
}

// Keep the selected slot row while the user changes a support height.
export function setHookHeights(p: Piece, inlet: number, outlet: number): Piece {
  const shape = { ...p.shape, hookOutlet: outlet }
  if (p.kind === 'straight') Object.assign(shape, { hookInlet: inlet })
  const next = { ...p, shape }
  next.y += hookLayout(p).rowOffset - hookLayout(next).rowOffset
  return next
}

// Keep the rail's incline and find an actual pair of slots and integer hooks
// that bring its port to the stationary port. The rail mesh can be reused.
export function alignHookRail(p: Piece, g: Geometry, port: V3, target: V3, settings: Numbers) {
  const { inlet, outlet, span, centerX } = hookLayout(p)
  const slot = g.stations?.[0].slots[0]
  if (!slot) return
  const x = target[0] - port[0] + slot[0] + span / 2
  let best: Piece | undefined
  let error = 1 // same joint tolerance as aligned()
  for (let h = 0; h <= hookHeightField.max; h++) {
    const high = h + inlet - outlet
    if (!validHookHeight(high)) continue
    const y = target[1] - port[1] + slot[1] - (h - outlet)
    try {
      const [left] = directPair(settings, x, y, span)
      const miss = Math.hypot(left.x + span / 2 - x, left.y - y)
      if (miss >= error) continue
      const next = setHookHeights(p, high, h)
      best = { ...next, x: left.x + span / 2 - centerX, y: left.y - hookLayout(next).rowOffset }
      error = miss
    } catch {
      // A different hook height may reach a usable row on the next panel.
    }
  }
  return best
}

// When a run starts at 2/0 mm there is no room below it for another rail.
// Shift the connected straight rails together, keeping each original slot and slope.
export function fitRailConnection(
  project: Project,
  moving: Piece,
  geometry: Geometry,
  port: V3,
  target: V3,
  stationary: Piece,
) {
  const match = (dy: number) =>
    alignHookRail(moving, geometry, port, [target[0], target[1] + dy, target[2]], project.settings)
  const updates = new Map<string, Piece>()
  const direct = match(0)
  if (direct) return updates.set(moving.id, direct)

  const run = new Set([stationary.id])
  for (const id of run) {
    for (const link of project.links) {
      if (link.from === id || link.to === id) run.add(link.from === id ? link.to : link.from)
    }
  }
  const rails = project.pieces.filter((p) => run.has(p.id))
  if (run.has(moving.id) || rails.some((p) => p.kind !== 'straight')) return
  const heights = rails.map((p) => hookLayout(p))
  for (let step = 1; step <= hookHeightField.max; step++) {
    for (const dy of [step, -step]) {
      if (!heights.every((h) => validHookHeight(h.inlet + dy) && validHookHeight(h.outlet + dy)))
        continue
      const next = match(dy)
      if (!next) continue
      rails.forEach((p, i) =>
        updates.set(p.id, setHookHeights(p, heights[i].inlet + dy, heights[i].outlet + dy)),
      )
      return updates.set(moving.id, next)
    }
  }
}
