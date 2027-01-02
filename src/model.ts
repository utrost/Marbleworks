import { sizeGrid, type BaseAddress } from './panels'
export { boardSlots } from './panels'
export type Kind =
  | 'wheel'
  | 'letters'
  | 'loop'
  | 'gridgate'
  | 'pegmaze'
  | 'finishflag'
  | 'valley'
  | 'laneshift'
  | 'tunnel'
  | 'start'
  | 'straight'
  | 'drop'
  | 'turn'
  | 'funnel'
  | 'zigzag'
  | 'wave'
  | 'spiral'
  | 'catch'
  | 'stairs'
  | 'bridge'
  | 'turnout'
  | 'bucket'
  | 'race'
  | 'lift'
export type V3 = [number, number, number]
export type Numbers = Record<string, number>
export interface Field {
  key: string
  label: string
  unit: string
  min: number
  max: number
  step: number
  initial: number
}
const field = (
  key: string,
  label: string,
  initial: number,
  min: number,
  max: number,
  unit = 'mm',
  step = 1,
): Field => ({ key, label, initial, min, max, unit, step })
const length = (v: number, min = 40) => field('length', 'Length', v, min, 240)
const fall = (v: number) => field('fall', 'Vertical drop', v, 2, 100)
const radius = (v: number) => field('radius', 'Turn radius', v, 20, 65)
const width = (v: number) => field('width', 'Mouth width', v, 24, 90)
const raceLanes = () => field('lanes', 'Lane center spacing', 32, 24, 48)
const raceFit = () => field('bearing', 'Moving fit clearance', 0.35, 0.2, 0.7, 'mm', 0.05)
export const mazeLength = (q: Numbers) => (q.rows + 1) * q.rowPitch
export const catalog: Record<
  Kind,
  { name: string; color: string; group: string; fields: Field[] }
> = {
  wheel: {
    name: 'Pocket wheel',
    color: '#cf9066',
    group: 'Mechanism',
    fields: [
      field('radius', 'Wheel radius', 32, 27, 45),
      field('pockets', 'Wheel pockets', 5, 4, 7, ''),
      field('entry', 'Inlet height above axle', 45, 43, 75),
      field('exit', 'Outlet runout', 48, 36, 68),
      raceFit(),
    ],
  },
  letters: {
    name: 'Flip-letter rail',
    color: '#83b6a2',
    group: 'Mechanism',
    fields: [
      field('letter', 'Letter', 6, 0, 25, ''),
      field('size', 'Letter tile size', 15, 12, 22),
      field('tip', 'Trigger reach', 12, 9, 16),
      field('length', 'Rail length', 82, 70, 120),
      field('fall', 'Rail fall', 11, 5, 20),
      raceFit(),
    ],
  },
  loop: {
    name: 'Vertical loop',
    color: '#ac99ca',
    group: 'Track',
    fields: [
      field('radius', 'Loop radius', 32, 26, 45),
      field('lead', 'Feeder length', 115, 95, 145),
      field('drop', 'Feeder drop', 136, 80, 170),
      field('separation', 'Extra crossover clearance', 7, 3, 18),
    ],
  },
  gridgate: {
    name: 'Two-lane starting gate',
    color: '#dd995c',
    group: 'Mechanism',
    fields: [
      length(74, 65),
      fall(14),
      raceLanes(),
      field('travel', 'Extra lift travel', 5, 2, 12),
      raceFit(),
    ],
  },
  pegmaze: {
    name: 'Peg maze',
    color: '#80b59f',
    group: 'Feature',
    fields: [
      field('rows', 'Peg rows', 3, 1, 5, ''),
      field('rowPitch', 'Row spacing', 32, 24, 40),
      field('slope', 'Tray slope', 11, 5, 18, '°'),
      raceLanes(),
      field('peg', 'Peg diameter', 6, 4, 9),
      field('pattern', 'Stagger direction', 1, 0, 1, ''),
      raceFit(),
    ],
  },
  finishflag: {
    name: 'Photo-finish flag',
    color: '#92a6ce',
    group: 'Mechanism',
    fields: [
      length(85, 76),
      fall(10),
      raceLanes(),
      field('trigger', 'Trigger clearance above floor', 4, 2, 7),
      field('resetSide', 'Reset tab side (0 rear, 1 front)', 1, 0, 1, ''),
      raceFit(),
    ],
  },
  valley: {
    name: 'Swoop valley',
    color: '#62b8b2',
    group: 'Track',
    fields: [length(156, 100), fall(16), field('dip', 'Valley depth', 12, 5, 35)],
  },
  laneshift: {
    name: 'Lane shift',
    color: '#a69ad7',
    group: 'Track',
    fields: [length(115, 100), fall(8), field('shift', 'Depth change', 26, 10, 55)],
  },
  tunnel: {
    name: 'Arch tunnel',
    color: '#dc976a',
    group: 'Track',
    fields: [
      length(108, 80),
      fall(8),
      field('arches', 'Arch count', 4, 2, 6, ''),
      field('rib', 'Arch thickness', 5, 3, 8),
      field('headroom', 'Extra headroom', 4, 1, 16),
    ],
  },
  stairs: {
    name: 'Stair cascade',
    color: '#ef9969',
    group: 'Feature',
    fields: [
      field('steps', 'Steps', 5, 2, 9, ''),
      field('tread', 'Tread length', 22, 14, 32),
      field('rise', 'Drop per step', 4, 3, 12),
      field('side', 'Sidewall height', 15, 9, 30),
    ],
  },
  bridge: {
    name: 'Crossing bridge',
    color: '#9ab3cd',
    group: 'Track',
    fields: [
      length(155, 100),
      fall(12),
      field('stand', 'Bridge offset', 32, 20, 60),
      field('span', 'Clear span', 48, 20, 70),
    ],
  },
  turnout: {
    name: 'Alternating turnout',
    color: '#d99b69',
    group: 'Mechanism',
    fields: [
      field('arm', 'Paddle reach', 23, 20, 32),
      field('angle', 'Paddle travel', 26, 18, 32, '°'),
      field('slope', 'Exit slope', 14, 8, 24, '°'),
      field('bearing', 'Axle clearance', 0.35, 0.2, 0.8, 'mm', 0.05),
    ],
  },
  bucket: {
    name: 'Batch-release bucket',
    color: '#b695c1',
    group: 'Mechanism',
    fields: [
      field('cup', 'Cup length', 49, 38, 75),
      field('pivot', 'Pivot from lip', 16, 10, 24),
      field('weight', 'Counterweight offset', 22, 14, 36),
      field('bearing', 'Axle clearance', 0.35, 0.2, 0.8, 'mm', 0.05),
    ],
  },
  race: {
    name: 'Overtaking bowl',
    color: '#76b8b2',
    group: 'Feature',
    fields: [
      length(150, 100),
      fall(20),
      field('width', 'Bowl width', 62, 45, 95),
      field('bank', 'Bank height', 8, 3, 18),
      field('lanes', 'Entry center spacing', 21, 15, 32),
    ],
  },
  lift: {
    name: 'Hand-cranked screw lift',
    color: '#9eb47e',
    group: 'Mechanism',
    fields: [
      field('height', 'Lift height', 122, 90, 180),
      field('pitch', 'Screw pitch', 26, 18, 45),
      field('crank', 'Crank radius', 27, 18, 45),
      field('bearing', 'Axle clearance', 0.4, 0.2, 0.8, 'mm', 0.05),
    ],
  },
  start: {
    name: 'Start cup',
    color: '#e9954c',
    group: 'Terminal',
    fields: [length(52), fall(10), width(38)],
  },
  straight: {
    name: 'Straight track',
    color: '#eeb65b',
    group: 'Track',
    fields: [length(130), fall(23)],
  },
  drop: { name: 'Drop chute', color: '#ee896c', group: 'Track', fields: [length(65), fall(32)] },
  turn: { name: 'Turnaround', color: '#8c99cb', group: 'Turn', fields: [radius(22), fall(18)] },
  funnel: {
    name: 'Funnel',
    color: '#cda3cf',
    group: 'Feature',
    fields: [
      field('mouth', 'Mouth diameter', 85, 55, 155),
      field('outlet', 'Outlet diameter', 22, 18, 50),
      field('height', 'Bowl depth', 30, 22, 85),
    ],
  },
  zigzag: {
    name: 'Zigzag',
    color: '#86bca7',
    group: 'Feature',
    fields: [
      length(140, 90),
      fall(16),
      field('cycles', 'Bends', 2, 1, 3, ''),
      field('amplitude', 'Bend depth', 15, 5, 24),
    ],
  },
  wave: {
    name: 'Wave track',
    color: '#76b9ba',
    group: 'Feature',
    fields: [
      length(155, 80),
      fall(16),
      field('amplitude', 'Wave height', 3, 1, 12),
      field('cycles', 'Waves', 2, 1, 3, ''),
    ],
  },
  spiral: {
    name: 'Spiral descent',
    color: '#93a9c8',
    group: 'Feature',
    fields: [
      radius(35),
      field('pitch', 'Pitch per turn', 28, 24, 65),
      field('turns', 'Turns', 1.5, 1, 3, '', 0.25),
    ],
  },
  catch: {
    name: 'Catch tray',
    color: '#a7bd7f',
    group: 'Terminal',
    fields: [length(63), fall(5), width(40)],
  },
}
export const physical = [
  field('marble', 'Marble diameter', 16, 8, 30, 'mm', 0.5),
  field('clearance', 'Running clearance', 2, 0.5, 6, 'mm', 0.25),
  field('thickness', 'Wall thickness', 2.4, 1.2, 5, 'mm', 0.1),
  field('nozzle', 'Nozzle diameter', 0.4, 0.2, 1, 'mm', 0.1),
  field('magnet', 'Magnet diameter', 10, 4, 20, 'mm', 0.1),
  field('magnetDepth', 'Magnet thickness', 3, 1, 8, 'mm', 0.1),
  field('fit', 'Pocket allowance (diameter)', 0.25, 0, 1, 'mm', 0.05),
  field('count', 'Magnet count', 2, 1, 5, ''),
  field('spacing', 'Magnet spacing', 24, 10, 55),
]
export const dimensions = [
  field('wallW', 'Wall width', 400, 200, 3000),
  field('wallH', 'Wall height', 270, 160, 2000),
  field('bedX', 'Bed width', 220, 60, 1000),
  field('bedY', 'Bed depth', 220, 60, 1000),
  field('bedZ', 'Build height', 250, 40, 1200),
]
export const gradeField = field('grade', 'Requested incline', 3, 0, 25, '°', 0.1)
export const universalFeet = (s: Numbers) => s.skadis === 1 && s.feet === 1
export const offsetField = field('offset', 'Wall offset', 28, 12, 240)
export const packingFields = [
  field('bedMargin', 'Bed edge margin', 8, 0, 30),
  field('partGap', 'Part spacing', 8, 1, 30),
]
export const allSettings = [...dimensions, ...physical, ...packingFields]
export const runFields = [
  field('releaseCount', 'Marbles per release', 2, 1, 6, ''),
  field('releaseDelay', 'Release interval', 1150, 200, 4000, 'ms', 50),
]
export const boardFields = [
  field('panel', 'Panel thickness', 5.2, 3, 8, 'mm', 0.1),
  field('hookFit', 'Hook clearance', 0.35, 0.15, 0.8, 'mm', 0.05),
  field('gridX', 'First slot X', 20, 8, 40, 'mm', 0.5),
  field('gridY', 'First slot Y', 20, 8, 40, 'mm', 0.5),
]
export const gridFields = [
  field('columns', 'Panel columns', 1, 1, 8, ''),
  field('rows', 'Panel rows', 1, 1, 8, ''),
  field('panelW', 'Panel width', 760, 200, 3000),
  field('panelH', 'Panel height', 560, 160, 2000),
  field('gapX', 'Horizontal gap', 0, 0, 500, 'mm', 0.5),
  field('gapY', 'Vertical gap', 0, 0, 500, 'mm', 0.5),
]
export const defaults = (fields: Field[]) =>
  Object.fromEntries(fields.map((f) => [f.key, f.initial]))
export interface Piece {
  id: string
  kind: Kind
  x: number
  y: number
  direction: 1 | -1
  inward: boolean
  shape: Numbers
  overrides: Numbers
}
export interface Link {
  from: string
  to: string
  drop: boolean
  branch?: number
}
export interface Project {
  version: 1
  name: string
  settings: Numbers
  pieces: Piece[]
  links: Link[]
}
export const settingsFor = (p: Piece, s: Numbers) => ({ ...s, ...p.overrides })
export function newPieceId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
export function piece(kind: Kind, x = 0, y = 0): Piece {
  return {
    id: newPieceId(),
    kind,
    x,
    y,
    direction: 1,
    inward: false,
    shape: {
      ...defaults([...catalog[kind].fields, offsetField]),
      offset: ['gridgate', 'pegmaze', 'finishflag'].includes(kind)
        ? 68
        : kind === 'race'
          ? 58
          : kind === 'lift'
            ? 50
            : offsetField.initial,
    },
    overrides: {},
  }
}
export const blank = (mount: 'v6' | 'compact' = 'v6'): Project => ({
  version: 1,
  name: 'Untitled run',
  settings: {
    ...defaults(allSettings),
    ...defaults(boardFields),
    ...defaults(gridFields),
    ...defaults(runFields),
    skadis: 1,
    feet: 1,
    inlineFeet: 1,
    sideGrip: 0,
    directHooks: Number(mount === 'v6'),
    wallW: 760,
    wallH: 560,
  },
  pieces: [],
  links: [],
})
export function example(): Project {
  const p = blank('compact')
  Object.assign(p.settings, { skadis: 0, wallW: 400, wallH: 270, releaseCount: 1 })
  p.name = 'Switchback Studio'
  const add = (
    kind: Kind,
    x: number,
    y: number,
    d: 1 | -1 = 1,
    offset = 28,
    inward = false,
    shape: Numbers = {},
  ) => {
    const a = piece(kind, x, y)
    Object.assign(a, { direction: d, inward })
    Object.assign(a.shape, { offset }, shape)
    if (p.pieces.length) p.links.push({ from: p.pieces.at(-1)!.id, to: a.id, drop: false })
    p.pieces.push(a)
  }
  add('start', 58, 218)
  add('straight', 110, 208)
  add('turn', 240, 185, 1, 28, false, { fall: 28 })
  add('wave', 240, 157, -1, 72, false, { fall: 36, amplitude: 4 })
  add('turn', 85, 121, -1, 72, true, { fall: 28 })
  add('straight', 85, 93, 1, 28, false, { length: 150, fall: 27 })
  add('catch', 235, 66)
  return p
}
export interface Port {
  pos: V3
  dir: V3
  mode: 'track' | 'vertical'
  width: number
}
export interface FootStation {
  seat?: { side: 'left' | 'right'; offset: number }
  base: BaseAddress
  pivot: V3
  slots: V3[]
  height: number
  compact: boolean
  fixed: boolean
}
export interface Geometry {
  legacyBase?: BaseAddress
  stations?: FootStation[]
  incline?: number
  printGeometry?: Geometry
  wallHardware?: boolean
  componentKey?: string
  vertices: Float32Array
  indices: Uint32Array
  min: V3
  max: V3
  inlet?: Port
  outlet?: Port
  spawn: V3
  target: V3
  volume: number
  alternate?: Port
  parts?: Geometry[]
  label?: string
  printFace?: 'top' | 'side' | 'bottom'
  motion?: {
    pivot: V3
    axis: V3
    initial: number
    limits?: [number, number]
    boxes?: { at: V3; size: V3 }[]
    hulls?: Float32Array[]
    slide?: number
    latch?: number
    lockPin?: boolean
    drive?: number
  }
}
export const exits = (g?: Geometry): Port[] =>
  [g?.outlet, g?.alternate].filter((v): v is Port => !!v)
export function raceExample(): Project {
  const p = blank('compact')
  p.settings.feet = 0
  p.name = 'Switchyard race'
  const gate = piece('turnout', 380, 380),
    reach = gate.shape.arm + 18,
    floor = -64 - reach * Math.tan((gate.shape.slope * Math.PI) / 180)
  const stairs = piece('stairs', 380 + reach, 380 + floor),
    bypass = piece('straight', 380 - reach, 380 + floor)
  bypass.direction = -1
  Object.assign(bypass.shape, { length: 128, fall: 27 })
  const right = piece(
    'catch',
    stairs.x + stairs.shape.steps * stairs.shape.tread,
    stairs.y - stairs.shape.steps * stairs.shape.rise,
  )
  const left = piece('catch', bypass.x - 128, bypass.y - 27)
  left.direction = -1
  p.pieces = [gate, stairs, bypass, right, left]
  p.links = [
    { from: gate.id, to: stairs.id, drop: false },
    { from: gate.id, to: bypass.id, drop: false, branch: 1 },
    { from: stairs.id, to: right.id, drop: false },
    { from: bypass.id, to: left.id, drop: false },
  ]
  return convertToFeet(p)
}
export function valleyExample(): Project {
  const p = blank('compact')
  p.name = 'Valley run'
  p.settings.releaseCount = 1
  let x = 112,
    y = 344,
    offset = offsetField.initial
  for (const kind of ['start', 'valley', 'laneshift', 'tunnel', 'catch'] as const) {
    const track = piece(kind, x, y)
    track.shape.offset = offset
    const previous = p.pieces.at(-1)
    if (previous) p.links.push({ from: previous.id, to: track.id, drop: false })
    p.pieces.push(track)
    x += track.shape.length
    y -= track.shape.fall
    if (kind === 'laneshift') offset += track.shape.shift
  }
  return p
}
export function rowExample(): Project {
  const p = blank('compact')
  p.name = 'Single-row run'
  p.settings.releaseCount = 1
  let x = 132,
    y = 320,
    depth = 36
  for (const kind of ['start', 'laneshift', 'tunnel', 'catch'] as const) {
    const a = piece(kind, x, y)
    a.shape.offset = depth
    a.shape.fall = kind === 'start' ? 4 : 3
    const previous = p.pieces.at(-1)
    if (previous) p.links.push({ from: previous.id, to: a.id, drop: false })
    p.pieces.push(a)
    x += a.shape.length
    y -= a.shape.fall
    if (kind === 'laneshift') depth += a.shape.shift
  }
  return p
}
export function pegRaceExample(): Project {
  const p = blank('compact')
  p.name = 'Pegboard Grand Prix'
  let x = 186,
    y = 330
  for (const kind of ['gridgate', 'pegmaze', 'finishflag'] as const) {
    const track = piece(kind, x, y)
    const previous = p.pieces.at(-1)
    if (previous) p.links.push({ from: previous.id, to: track.id, drop: false })
    p.pieces.push(track)
    const run = kind === 'pegmaze' ? mazeLength(track.shape) : track.shape.length
    x += run
    y -= kind === 'pegmaze' ? run * Math.tan((track.shape.slope * Math.PI) / 180) : track.shape.fall
  }
  return p
}
export function stuntExample(): Project {
  const p = blank('compact')
  p.name = 'Loop and letters'
  p.settings.releaseCount = 1
  const loop = piece('loop', 126, 422)
  const { lead, radius, drop, separation, offset } = loop.shape
  const depth =
    offset + p.settings.marble + p.settings.clearance + 2 * p.settings.thickness + separation
  const wheel = piece('wheel', loop.x + lead + radius + 26, loop.y - drop - 6)
  wheel.shape.offset = depth
  const letters = piece(
    'letters',
    wheel.x + 2 * wheel.shape.radius + 18 + wheel.shape.exit,
    wheel.y - wheel.shape.entry - wheel.shape.radius - 2 - 9,
  )
  letters.shape.offset = depth
  const tray = piece('catch', letters.x + letters.shape.length, letters.y - letters.shape.fall)
  tray.shape.offset = depth
  p.pieces = [loop, wheel, letters, tray]
  p.links = p.pieces.slice(1).map((a, i) => ({ from: p.pieces[i].id, to: a.id, drop: false }))
  return p
}
export function feetExample(): Project {
  const p = blank('compact')
  p.name = 'Universal feet workshop'
  p.settings.releaseCount = 1
  const length = 200,
    span = 120,
    slope = 6 / span
  const cos = 1 / Math.hypot(1, slope),
    run = length * cos,
    drop = run * slope
  // Put the first pair exactly over two standard bases with marked 6 and 0 mm feet.
  const row = 260,
    highX = 240,
    inset = (run - span) / 2
  const startX = highX - inset
  const startY = row - 4 + 6 + slope * inset + (p.settings.thickness + 11.4) / cos
  const first = piece('straight', startX, startY),
    second = piece('straight', startX + run, startY - drop)
  for (const a of [first, second]) Object.assign(a.shape, { length, grade: 2.9 })
  const tray = piece('catch', startX + 2 * run, startY - 2 * drop)
  p.pieces = [first, second, tray]
  p.links = [
    { from: first.id, to: second.id, drop: false },
    { from: second.id, to: tray.id, drop: false },
  ]
  return p
}
export function directExample(): Project {
  const p = blank()
  p.name = 'V6 direct-hook workshop'
  p.settings.releaseCount = 1
  const rail = piece('straight', 280, 263)
  Object.assign(rail.shape, { length: 80, grade: 2.9 })
  // Allow the tilted channel lips to clear the upright mouth of the tray.
  const tray = piece('catch', 360.45, 258.83)
  p.pieces = [rail, tray]
  p.links = [{ from: rail.id, to: tray.id, drop: false }]
  return p
}
export function sideGripExample(): Project {
  const p = blank('compact')
  p.name = 'Wall-side clip trial'
  p.settings.sideGrip = 1
  p.settings.releaseCount = 1
  const rail = piece('straight', 260, 279)
  Object.assign(rail.shape, { length: 80, grade: 3.6 })
  const tray = piece('catch', 339.72, 272.68)
  p.pieces = [rail, tray]
  p.links = [{ from: rail.id, to: tray.id, drop: false }]
  return p
}
export function panelExample(): Project {
  const p = feetExample()
  p.name = 'Four by two · seam run'
  p.settings = sizeGrid({ ...p.settings, columns: 4, rows: 2, gapX: 10, gapY: 10 })
  for (const a of p.pieces) a.x += 450
  return p
}
export function mountingSettings(s: Numbers, skadis: number, feet: number): Numbers {
  if (!skadis || !feet) s = { ...s, sideGrip: 0, directHooks: 0 }
  if (!skadis) {
    const wallW = s.steelW ?? s.panelW,
      wallH = s.steelH ?? s.panelH
    return { ...s, skadis, feet, wallW, wallH, steelW: wallW, steelH: wallH }
  }
  if (s.skadis) return sizeGrid({ ...s, skadis, feet })
  // A steel-only project uses its original wall dimensions for its first panel.
  const panel: Numbers = s.steelW === undefined ? { panelW: s.wallW, panelH: s.wallH } : {}
  return sizeGrid({ ...s, ...panel, skadis, feet, steelW: s.wallW, steelH: s.wallH })
}
export function convertToFeet(project: Project, sideGrip = false, direct = false): Project {
  const p = structuredClone(project)
  p.settings = {
    ...mountingSettings(p.settings, 1, 1),
    inlineFeet: 1,
    sideGrip: Number(sideGrip),
    directHooks: Number(direct),
  }
  for (const a of p.pieces)
    if (!universalFeet(project.settings) && a.kind === 'straight') {
      a.shape.grade = Math.min(
        gradeField.max,
        (Math.atan2(a.shape.fall, a.shape.length) * 180) / Math.PI,
      )
      a.shape.length = Math.min(240, Math.hypot(a.shape.length, a.shape.fall))
    }
  return p
}
export type Models = Record<string, Geometry>
export const designKey = (p: Piece, s: Numbers) =>
  JSON.stringify([
    p.kind,
    p.direction,
    p.inward,
    universalFeet(s)
      ? [
          1,
          s.inlineFeet ?? 0,
          s.sideGrip ?? 0,
          s.directHooks ?? 0,
          p.shape.grade ?? gradeField.initial,
        ]
      : 0,
    s.skadis
      ? [p.x, p.y, s.wallW, s.wallH, ...[...boardFields, ...gridFields].map((f) => s[f.key])]
      : 0,
    ...[...catalog[p.kind].fields, offsetField].map((f) => p.shape[f.key]),
    ...physical.map((f) => settingsFor(p, s)[f.key]),
  ])
export function world(p: Piece, v: V3): V3 {
  return [v[0] + p.x, v[1] + p.y, v[2]]
}
export const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export function aligned(a: Piece, ga: Geometry, b: Piece, gb: Geometry, drop: boolean, branch = 0) {
  const output = exits(ga)[branch]
  if (!output || !gb.inlet) return false
  const u = world(a, output.pos),
    v = world(b, gb.inlet.pos)
  if (drop) return Math.hypot(u[0] - v[0], u[2] - v[2]) < 5 && u[1] >= v[1] && u[1] - v[1] <= 150
  return dist(u, v) < 1 && compatible(output, gb.inlet)
}
export function compatible(a: Port, b: Port) {
  return (
    a.mode === b.mode &&
    b.width + 0.25 >= a.width &&
    a.dir.reduce((sum, v, i) => sum + v * b.dir[i], 0) > 0.88
  )
}
export function readProject(value: unknown): Project {
  if (!value || typeof value !== 'object') throw Error('Choose a Marbleworks project JSON file.')
  const p = value as Project
  if (
    p.version !== 1 ||
    typeof p.name !== 'string' ||
    !Array.isArray(p.pieces) ||
    p.pieces.length > 300 ||
    !Array.isArray(p.links)
  )
    throw Error('Unsupported or incomplete project.')
  const valid = (n: unknown, f: Field) =>
    typeof n === 'number' &&
    Number.isFinite(n) &&
    n >= f.min &&
    n <= f.max &&
    (f.step !== 1 || f.unit !== '' || Number.isInteger(n))
  if (!p.settings) throw Error('Missing project hardware settings.')
  p.settings = {
    ...defaults(packingFields),
    ...defaults(boardFields),
    ...defaults(runFields),
    releaseCount: 1,
    skadis: 0,
    feet: 0,
    inlineFeet: 0,
    sideGrip: 0,
    directHooks: 0,
    ...p.settings,
  }
  const grid: Numbers = {
    ...defaults(gridFields),
    panelW: p.settings.wallW,
    panelH: p.settings.wallH,
    ...p.settings,
  }
  if (!gridFields.every((f) => valid(grid[f.key], f))) throw Error('Invalid SKÅDIS panel grid.')
  p.settings = grid.skadis ? sizeGrid(grid) : grid
  if (
    (grid.steelW !== undefined && !valid(grid.steelW, dimensions[0])) ||
    (grid.steelH !== undefined && !valid(grid.steelH, dimensions[1])) ||
    ![0, 1].includes(p.settings.skadis) ||
    ![0, 1].includes(p.settings.feet) ||
    ![0, 1].includes(p.settings.inlineFeet) ||
    ![0, 1].includes(p.settings.sideGrip) ||
    ![0, 1].includes(p.settings.directHooks) ||
    (p.settings.directHooks === 1 &&
      (!universalFeet(p.settings) || p.settings.sideGrip !== 0 || !p.settings.inlineFeet)) ||
    (p.settings.sideGrip === 1 && (!universalFeet(p.settings) || p.settings.inlineFeet !== 1)) ||
    ![
      ...(p.settings.skadis ? allSettings.slice(2) : allSettings),
      ...boardFields,
      ...runFields,
    ].every((f) => valid(p.settings[f.key], f))
  )
    throw Error('Invalid project hardware settings.')
  const ids = new Set<string>()
  for (const a of p.pieces) {
    if (
      !a ||
      !Object.hasOwn(catalog, a.kind) ||
      typeof a.id !== 'string' ||
      ids.has(a.id) ||
      !Number.isFinite(a.x) ||
      !Number.isFinite(a.y) ||
      ![1, -1].includes(a.direction) ||
      typeof a.inward !== 'boolean' ||
      !a.shape ||
      !a.overrides
    )
      throw Error('Invalid element in project.')
    ids.add(a.id)
    if (
      (a.shape.grade !== undefined && !valid(a.shape.grade, gradeField)) ||
      ![...catalog[a.kind].fields, offsetField].every((f) => valid(a.shape[f.key], f)) ||
      !Object.entries(a.overrides).every(([k, n]) =>
        physical.some((f) => f.key === k && valid(n, f)),
      )
    )
      throw Error('Invalid element dimensions.')
  }
  if (
    !p.links.every(
      (l) =>
        l &&
        ids.has(l.from) &&
        ids.has(l.to) &&
        l.from !== l.to &&
        typeof l.drop === 'boolean' &&
        (l.branch === undefined ||
          l.branch === 0 ||
          (l.branch === 1 && p.pieces.some((a) => a.id === l.from && a.kind === 'turnout'))),
    )
  )
    throw Error('Invalid connection in project.')
  return p
}
