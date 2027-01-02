import { describeBase } from './panels'
import { zipSync, strToU8 } from 'fflate'
import {
  catalog,
  designKey,
  settingsFor,
  universalFeet,
  requireDirectHooks,
  type Piece,
  type Project,
  type Models,
  type Geometry,
} from './model'
export type ExportMode = 'piece' | 'element' | 'hardware' | 'parts' | 'plates'
export const isSelectedExport = (mode: ExportMode) =>
  ['piece', 'element', 'hardware'].includes(mode)
interface Item {
  p: Piece
  g: Geometry
  x: number
  y: number
  rot: boolean
}
export const sizeOf = (g: Geometry) => g.max.map((n, i) => n - g.min[i])
const safe = (s: string) =>
  s
    .toLowerCase()
    .replace(/ -(\d)/g, ' minus $1')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'run'
const n = (x: number) => String(Number(x.toFixed(5)))
// Place removable mechanisms on a broad face using a proper rotation (preserve winding).
const printMeshes = new WeakMap<Geometry, Geometry>()
function forPlate(g: Geometry) {
  const source = g
  if (g?.printGeometry) g = { ...g.printGeometry, label: g.label, printFace: g.printFace }
  if (!g?.printFace) return g
  const cached = printMeshes.get(source)
  if (cached) return cached
  const rotate = (x: number, y: number, z: number): Geometry['min'] =>
    g.printFace === 'top' ? [x, z, -y] : g.printFace === 'bottom' ? [x, -z, y] : [-z, y, x]
  const vertices = g.vertices.slice()
  for (let i = 0; i < vertices.length; i += 3)
    vertices.set(rotate(vertices[i], vertices[i + 1], vertices[i + 2]), i)
  const a = rotate(...g.min),
    b = rotate(...g.max)
  const result = {
    ...g,
    vertices,
    min: a.map((v, i) => Math.min(v, b[i])) as Geometry['min'],
    max: a.map((v, i) => Math.max(v, b[i])) as Geometry['max'],
  }
  printMeshes.set(source, result)
  return result
}
export function pack(project: Project, pieces: Piece[], models: Models): Item[][] {
  const { bedX, bedY, bedZ, partGap: gap, bedMargin: margin } = project.settings
  const plates: Item[][] = []
  const ordered = pieces.flatMap((p) =>
    (models[p.id]?.parts ?? [models[p.id]]).map((g) => ({ p, g: forPlate(g) })),
  )
  if (ordered.some((a) => !a.g)) throw Error('Resolve geometry errors before exporting.')
  ordered.sort(
    (a, b) => Math.max(...sizeOf(b.g).slice(0, 2)) - Math.max(...sizeOf(a.g).slice(0, 2)),
  )
  for (const { p, g } of ordered) {
    const [w, h, z] = sizeOf(g)
    const usableX = bedX - 2 * margin,
      usableY = bedY - 2 * margin
    if (z > bedZ || !((w <= usableX && h <= usableY) || (h <= usableX && w <= usableY)))
      throw Error(
        catalog[p.kind].name +
          ' is ' +
          sizeOf(g)
            .map((n) => n.toFixed(1))
            .join(' × ') +
          ' mm and exceeds the build volume with a ' +
          margin +
          ' mm edge margin.',
      )
    let placed = false
    for (let i = 0; i <= plates.length; i++) {
      const plate = plates[i] ?? [],
        xs = [margin],
        ys = [margin]
      for (const a of plate) {
        const s = sizeOf(a.g)
        xs.push(a.x + s[a.rot ? 1 : 0] + gap)
        ys.push(a.y + s[a.rot ? 0 : 1] + gap)
      }
      for (const y of ys.sort((a, b) => a - b))
        for (const x of xs.sort((a, b) => a - b)) {
          if (placed) break
          for (const rot of [false, true]) {
            const width = rot ? h : w,
              height = rot ? w : h
            if (x + width > bedX - margin || y + height > bedY - margin) continue
            if (
              plate.some((a) => {
                const s = sizeOf(a.g)
                return (
                  x < a.x + s[a.rot ? 1 : 0] + gap &&
                  x + width + gap > a.x &&
                  y < a.y + s[a.rot ? 0 : 1] + gap &&
                  y + height + gap > a.y
                )
              })
            )
              continue
            plate.push({ p, g, x, y, rot })
            plates[i] = plate
            placed = true
            break
          }
        }
      if (placed) break
    }
  }
  return plates
}
export function threeMF(items: Item[]) {
  const objects = items.map(({ p, g, x, y, rot }, i) => {
    const vertices = [],
      triangles = []
    for (let j = 0; j < g.vertices.length; j += 3) {
      const vx = g.vertices[j] - g.min[0],
        vy = g.vertices[j + 1] - g.min[1],
        vz = g.vertices[j + 2] - g.min[2]
      vertices.push(
        '<vertex x="' +
          n(x + (rot ? sizeOf(g)[1] - vy : vx)) +
          '" y="' +
          n(y + (rot ? vx : vy)) +
          '" z="' +
          n(vz) +
          '"/>',
      )
    }
    for (let j = 0; j < g.indices.length; j += 3)
      triangles.push(
        '<triangle v1="' +
          g.indices[j] +
          '" v2="' +
          g.indices[j + 1] +
          '" v3="' +
          g.indices[j + 2] +
          '"/>',
      )
    return (
      '<object type="model" id="' +
      (i + 1) +
      '" name="' +
      (g.label ?? catalog[p.kind].name) +
      '"><mesh><vertices>' +
      vertices.join('') +
      '</vertices><triangles>' +
      triangles.join('') +
      '</triangles></mesh></object>'
    )
  })
  const build = items.map((_, i) => '<item objectid="' + (i + 1) + '"/>').join('')
  return zipSync({
    '[Content_Types].xml': strToU8(
      '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
    ),
    '_rels/.rels': strToU8(
      '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
    ),
    '3D/3dmodel.model': strToU8(
      '<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>' +
        objects.join('') +
        '</resources><build>' +
        build +
        '</build></model>',
    ),
  })
}
export function makeExport(mode: ExportMode, p: Project, models: Models, selected: string) {
  requireDirectHooks(p.settings)
  return makeExportForMount(mode, p, models, selected)
}

export function makeExportForMount(mode: ExportMode, p: Project, models: Models, selected: string) {
  const pieces = isSelectedExport(mode) ? p.pieces.filter((a) => a.id === selected) : p.pieces
  if (!pieces.length) throw Error('Choose an element to export.')
  if (mode === 'element' || mode === 'hardware') {
    const track = pieces[0],
      geometry = models[track.id]
    if (!geometry || !universalFeet(p.settings))
      throw Error('Separate mount downloads require universal feet.')
    const parts = geometry.parts!.filter((g) => Boolean(g.wallHardware) === (mode === 'hardware'))
    const plates = pack(p, pieces, { [track.id]: { ...geometry, parts } })
    const name = safe(catalog[track.kind].name) + '-' + mode
    return plates.length === 1
      ? { name: name + '.3mf', bytes: threeMF(plates[0]) }
      : {
          name: name + '.zip',
          bytes: zipSync(
            Object.fromEntries(
              plates.map((plate, i) => [name + '-' + (i + 1) + '.3mf', threeMF(plate)]),
            ),
          ),
        }
  }
  const plates = pack(p, pieces, models)
  if (mode === 'piece' && plates.length === 1)
    return { name: safe(catalog[pieces[0].kind].name) + '.3mf', bytes: threeMF(plates[0]) }
  if (universalFeet(p.settings)) return feetArchive(mode, p, pieces, models, plates)
  const files: Record<string, Uint8Array> = {},
    groups = new Map<string, Piece[]>(),
    magnets = new Map<string, number>()
  for (const a of pieces) {
    const key = designKey(a, p.settings)
    groups.set(key, [...(groups.get(key) ?? []), a])
    const h = settingsFor(a, p.settings),
      mag = h.magnet + ' × ' + h.magnetDepth + ' mm'
    if (!p.settings.skadis) magnets.set(mag, (magnets.get(mag) ?? 0) + h.count)
  }
  const manifest = [p.name, '', 'PRINTED PARTS']
  let id = 0
  for (const group of groups.values()) {
    const a = group[0],
      file = safe(catalog[a.kind].name) + '-' + ++id + '.3mf'
    manifest.push(group.length + ' × ' + file + ' (' + catalog[a.kind].name + ')')
    if (mode === 'parts') {
      const items = pack(p, [a], models)
      items.forEach((plate, i) => {
        const name = items.length === 1 ? file : file.replace('.3mf', '-plate-' + (i + 1) + '.3mf')
        files[name] = threeMF(plate)
        if (items.length > 1) manifest.push('  ' + name)
      })
    }
    if (models[a.id].parts) manifest.push('  ' + models[a.id].parts!.map((s) => s.label).join(', '))
  }
  if (mode !== 'parts')
    plates.forEach((plate, i) => {
      const file = 'plate-' + (i + 1) + '.3mf'
      files[file] = threeMF(plate)
      manifest.push(file + ' — ' + plate.map((a) => catalog[a.p.kind].name).join(', '))
    })
  manifest.push(
    '',
    p.settings.skadis ? 'SKÅDIS BRACKETS' : 'DISC MAGNETS',
    ...(p.settings.skadis
      ? [
          pieces.length +
            ' × removable two-hook bracket. Insert both tails, lower the bracket, and slide the track socket down onto its rail.',
        ]
      : []),
    ...Array.from(magnets, ([s, c]) => c + ' × ' + s),
    '',
    'Print each object separately in the supplied plate layout. Enable removable supports beneath projections.',
    ...(p.settings.skadis ? [] : ['Glue discs into the rear pockets after printing.']),
    ...assemblyNotes(pieces),
  )
  if (p.settings.skadis)
    for (const [i, track] of pieces.entries()) {
      const base = models[track.id].legacyBase
      if (base)
        manifest.push(
          i +
            1 +
            '. ' +
            catalog[track.kind].name +
            ' · panel ' +
            describeBase(base) +
            ' mm from panel bottom left',
        )
    }
  files['parts-list.txt'] = strToU8(manifest.join('\n'))
  return { name: safe(p.name) + '-' + mode + '.zip', bytes: zipSync(files, { level: 0 }) }
}
function feetArchive(
  mode: ExportMode,
  p: Project,
  pieces: Piece[],
  models: Models,
  plates: Item[][],
) {
  const groups = new Map<string, { track: Piece; g: Geometry; qty: number }>()
  const files: Record<string, Uint8Array> = {}
  for (const track of pieces) {
    for (const g of models[track.id].parts!) {
      const key =
        g.componentKey ??
        JSON.stringify([track.kind, track.shape, track.overrides, track.direction, g.label])
      const group = groups.get(key)
      if (group) group.qty++
      else groups.set(key, { track, g, qty: 1 })
    }
  }
  const lines = [p.name, '', 'PRINTED COMPONENTS (quantity × design)']
  let id = 0
  for (const { track, g, qty } of groups.values()) {
    const label =
      g.label === 'Track body'
        ? catalog[track.kind].name +
          (p.settings.directHooks
            ? ' with V6 sockets'
            : p.settings.sideGrip
              ? ' with rear buttons'
              : ' with grip edge')
        : g.label!
    const name = String(++id).padStart(2, '0') + '-' + safe(label) + '.3mf'
    lines.push(qty + ' × ' + label + (mode === 'parts' ? ' — ' + name : ''))
    if (mode === 'parts') files[name] = threeMF(pack(p, [track], { [track.id]: g })[0])
  }
  if (mode !== 'parts')
    plates.forEach((items, i) => (files['plate-' + (i + 1) + '.3mf'] = threeMF(items)))
  lines.push('', 'WALL INSTALLATION (slot coordinates from each panel bottom left, mm)')
  for (const [i, track] of pieces.entries()) {
    lines.push(i + 1 + '. ' + catalog[track.kind].name)
    for (const s of models[track.id].stations ?? [])
      lines.push(
        '  ' +
          describeBase(s.base) +
          (s.seat ? ' · ' + s.seat.side + ' seat · foot X ' + s.seat.offset + ' mm' : '') +
          ' — ' +
          s.height +
          ' mm — ' +
          (p.settings.directHooks
            ? s.fixed
              ? 'locating socket'
              : 'sliding socket'
            : p.settings.sideGrip
              ? s.fixed
                ? 'locating fork + keeper'
                : 'sliding fork + keeper'
              : s.fixed
                ? 'lock with wedge'
                : 'sliding clip'),
      )
  }
  lines.push(
    '',
    p.settings.directHooks
      ? 'Insert each V6 hook into its listed board slot and lower it into place. Press the rear sockets over the pins until they latch and bear on the support noses. Pinch the spring pins to release.'
      : p.settings.sideGrip
        ? 'Install the low-profile base and slide each foot onto its listed seat. Lower both rear buttons into the open forks. Press a keeper down over each fork until its side detents engage. Pull both keepers upward and lift the element free. Keep the sliding fork free to accommodate incline.'
        : 'Seat both hooks and slide the foot socket onto the wall base. Slide the saddle onto the grip edge, then seat the journal in the foot. Push the tapered wedge under the flange of the fixed clip. Keep the sliding end free. Use removable supports where needed.',
    ...assemblyNotes(pieces),
  )
  files['parts-list.txt'] = strToU8(lines.join('\n'))
  return {
    name:
      (mode === 'piece' ? safe(catalog[pieces[0].kind].name) : safe(p.name) + '-' + mode) + '.zip',
    bytes: zipSync(files, { level: 0 }),
  }
}
export function assemblyNotes(pieces: Piece[]) {
  const notes: Partial<Record<Piece['kind'], string>> = {
    loop: 'Loop: install the feeder high on the board. The marble rolls around the loop before leaving on the outer lane. Use removable supports under the crossover.',
    wheel:
      'Wheel: place the rotor between the rear frame and removable front cover. Register the cover on the runout locating pin, insert the headed axle from behind and fit the clip.',
    letters:
      'Letter rail: lower the tile sleeve into the two open axle saddles, with the tile behind the cover and the trigger pointing down. Insert the axle and retaining clip. Turn the tile back under its cover to reset.',
    gridgate:
      'Gate assembly: lower the two fingers through the overhead guide. Stage a marble behind each finger and lift the shared tab to start.',
    pegmaze:
      'Maze assembly: seat each removable peg in a floor socket. Lift pegs out to change the course.',
    finishflag:
      'Finish assembly: place the flag over the central post with its pointer centered upstream, fit the latch guide over the keyed post, then drop the locking pin through the guide. Lift the pin and recenter the pointer to reset.',
    turnout:
      'Turnout: insert the paddle fin up, slide the headed axle through the cheeks and paddle, and press the clip into the axle groove. Tilt the paddle to a stop before releasing marbles.',
    bucket:
      'Bucket: put the bucket between the cheeks with its short lip over the exit. Insert the axle and press the clip into its groove. Tune the counterweight offset using your marbles.',
    lift: 'Lift: seat the auger in the bottom bearing, slip the bearing cap over the shaft onto the sleeve, then fit the crank onto the flat on the shaft. Turn the crank to raise marbles.',
  }
  return [...new Set(pieces.map((p) => notes[p.kind]).filter((n): n is string => !!n))]
}
export function download(name: string, data: Uint8Array | string) {
  const url = URL.createObjectURL(
    new Blob([typeof data === 'string' ? data : new Uint8Array(data).buffer]),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
