// Historical layouts used by geometry and mechanism regression tests.
export * from '../../src/model'
export { parseProject as readProject } from '../../src/model'
import {
  blank as newWall,
  piece,
  universalFeet,
  gradeField,
  type Project,
  type Numbers,
  type Kind,
  valleyExample as valley,
  rowExample as row,
  pegRaceExample as grandPrix,
  stuntExample as stunts,
} from '../../src/model'
import { sizeGrid } from '../../src/panels'
export function blank(_mount?: 'compact') {
  const p = newWall()
  p.settings.directHooks = 0
  return p
}
function compact(p: Project) {
  p.settings.directHooks = 0
  return p
}
export const valleyExample = () => compact(valley())
export function rowExample() {
  const p = compact(row())
  for (const a of p.pieces) a.x -= 12
  return p
}
export const pegRaceExample = () => compact(grandPrix())
export const stuntExample = () => compact(stunts())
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
