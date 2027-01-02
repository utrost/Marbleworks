import type { Numbers, V3 } from './model'

export interface Panel {
  id: string
  x: number
  y: number
  width: number
  height: number
}
export interface BaseSite {
  x: number
  y: number
  panel: Panel
}
export interface BaseAddress {
  panel: string
  slots: V3[]
}
export function panelLayout(s: Numbers): Panel[] {
  if (!s.skadis) return [{ id: '', x: 0, y: 0, width: s.wallW, height: s.wallH }]
  const width = s.panelW ?? s.wallW,
    height = s.panelH ?? s.wallH
  const result: Panel[] = []
  for (let row = 0; row < (s.rows ?? 1); row++)
    for (let col = 0; col < (s.columns ?? 1); col++)
      result.push({
        id: String.fromCharCode(65 + col) + (row + 1),
        x: col * (width + (s.gapX ?? 0)),
        y: row * (height + (s.gapY ?? 0)),
        width,
        height,
      })
  return result
}
export function sizeGrid(s: Numbers): Numbers {
  return {
    ...s,
    wallW: s.columns * s.panelW + (s.columns - 1) * s.gapX,
    wallH: s.rows * s.panelH + (s.rows - 1) * s.gapY,
  }
}
// Generate slot rows in panel-local coordinates. Both renderers and all mounts use this origin.
function* slotRows(s: Numbers, p: Panel) {
  for (let row = 0, y = s.gridY; y <= p.height - 8; row++, y += 20)
    yield { y: p.y + y, first: p.x + s.gridX + (row % 2) * 20, last: p.x + p.width - 3 }
}
export function boardSlots(s: Numbers): V3[] {
  const slots: V3[] = []
  for (const panel of panelLayout(s))
    for (const r of slotRows(s, panel))
      for (let x = r.first; x <= r.last; x += 40) slots.push([x, r.y, 0])
  return slots
}
// A direct hook takes one slot. Each end must have board material under
// its heel and above its latch, even when the other end is on another panel.
export function directPair(s: Numbers, x: number, y: number, span: number): [BaseSite, BaseSite] {
  const sites: BaseSite[] = []
  for (const panel of panelLayout(s)) {
    if (x + span / 2 + 40 < panel.x || x - span / 2 - 40 > panel.x + panel.width) continue
    for (const row of slotRows(s, panel)) {
      if (Math.abs(row.y - y) > 31 || row.y - panel.y < 25 || panel.y + panel.height - row.y < 14)
        continue
      for (
        let cx = row.first + Math.max(0, Math.ceil((x - span / 2 - 32 - row.first) / 40)) * 40;
        cx <= Math.min(row.last, x + span / 2 + 32);
        cx += 40
      )
        sites.push({ x: cx, y: row.y, panel })
    }
  }
  let best: [BaseSite, BaseSite] | undefined
  let distance = Infinity
  for (const left of sites) {
    const right = sites.find(
      (b) => Math.abs(b.x - left.x - span) < 0.001 && Math.abs(b.y - left.y) < 0.001,
    )
    if (!right) continue
    const d = Math.hypot(left.x + span / 2 - x, left.y - y)
    if (d < distance && d <= 32) {
      best = [left, right]
      distance = d
    }
  }
  return best ?? noBase(s, x, y)
}

export function baseSites(s: Numbers, x: number, y: number): BaseSite[] {
  const options: BaseSite[] = []
  for (const panel of panelLayout(s)) {
    if (
      x < panel.x - 90 ||
      x > panel.x + panel.width + 90 ||
      y < panel.y - 64 ||
      y > panel.y + panel.height + 64
    )
      continue
    for (const row of slotRows(s, panel)) {
      // All bases span 49 mm. The compact shoe ends 12 mm below its slot row.
      if (
        Math.abs(row.y - y) > 62.001 ||
        row.y - (s.feet && s.inlineFeet ? 12 : 20) < panel.y ||
        row.y + 5 > panel.y + panel.height
      )
        continue
      const first = row.first + 20
      for (let i = Math.max(0, Math.ceil((x - 84 - first) / 40)); first + 40 * i <= x + 84; i++) {
        const cx = first + 40 * i
        if (cx + 20 <= row.last && cx - 24.5 >= panel.x && cx + 24.5 <= panel.x + panel.width)
          options.push({ x: cx, y: row.y, panel })
      }
    }
  }
  return options
}
export function address(site: BaseSite): BaseAddress {
  return {
    panel: site.panel.id,
    slots: [-20, 20].map((dx) => [site.x + dx - site.panel.x, site.y - site.panel.y, 0]) as [
      V3,
      V3,
    ],
  }
}
export function describeBase(base: BaseAddress) {
  return base.panel + ' · ' + base.slots.map((v) => '(' + v[0] + ', ' + v[1] + ')').join(' / ')
}
export function noBase(s: Numbers, x: number, y: number): never {
  const panels = panelLayout(s)
  const distance = (p: Panel) =>
    Math.hypot(Math.max(p.x - x, 0, x - p.x - p.width), Math.max(p.y - y, 0, y - p.y - p.height))
  const columns = s.columns ?? 1
  let nearestSeam = Infinity,
    boundary = 'the edge of ' + panels.reduce((a, b) => (distance(a) <= distance(b) ? a : b)).id
  for (const [i, p] of panels.entries()) {
    const right = i % columns < columns - 1 ? panels[i + 1] : undefined,
      above = panels[i + columns]
    for (const [other, dx, dy] of [
      [right, p.width, 0],
      [above, 0, p.height],
    ] as const) {
      if (!other) continue
      const x0 = p.x + dx,
        y0 = p.y + dy
      const d = distance({
        id: '',
        x: x0,
        y: y0,
        width: dx ? other.x - x0 : p.width,
        height: dy ? other.y - y0 : p.height,
      })
      if (d <= 86.5 && d < nearestSeam) {
        nearestSeam = d
        boundary = 'the seam between ' + p.id + ' and ' + other.id
      }
    }
  }
  throw Error(
    'No complete hook base within reach near ' +
      boundary +
      '. Move this element or reduce the panel gap.',
  )
}
