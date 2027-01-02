// Regenerate with npx tsx scripts/export-height-kit.ts. Add --tray for the catch tray plate.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import Module, { type Manifold } from 'manifold-3d'
import { strToU8, zipSync } from 'fflate'
import { generate } from '../src/geometry'
import { pack } from '../src/export'
import { directExample, dist, world, type Geometry, type V3 } from '../src/model'
import { tooling } from '../src/mechanics'
import { directHook, ledge, pinWidth } from '../src/directHook'

const api = await Module()
api.setup()
const c = tooling(api, (m) => m)
const withTray = process.argv.includes('--tray')
const project = directExample()
const rail = project.pieces[0]
const model = generate(api, rail, project.settings)
const body = model.parts![0]
const printRail = pack(project, [rail], { [rail.id]: body })[0][0].g
const heights = [14, 12, 10, 8, 6, 4, 2, 0]
const colors = ['#000000', '#FFFFFF']
const black = 1
const white = 2
const resources: string[] = []
const items: string[] = []
const settings: string[] = []
const instances: string[] = []
const footprints: { x: number; y: number; w: number; h: number }[] = []
let nextID = 2 // resource 1 contains the two printable materials
const number = (v: number) => Number(v.toFixed(5))
type Mesh = Pick<Geometry, 'vertices' | 'indices'>
function meshResource(name: string, mesh: Mesh, filament: number) {
  const id = nextID++
  const vertices = [],
    faces = []
  for (let i = 0; i < mesh.vertices.length; i += 3) {
    const [x, y, z] = mesh.vertices.subarray(i, i + 3)
    vertices.push(`<vertex x="${number(x)}" y="${number(y)}" z="${number(z)}"/>`)
  }
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = mesh.indices.subarray(i, i + 3)
    faces.push(`<triangle v1="${a}" v2="${b}" v3="${c}"/>`)
  }
  resources.push(
    `<object id="${id}" type="model" name="${name}" pid="1" pindex="${filament - 1}"><mesh><vertices>${vertices.join('')}</vertices><triangles>${faces.join('')}</triangles></mesh></object>`,
  )
  return { id, name, filament }
}
function manifoldMesh(m: Manifold): Mesh {
  assert.equal(m.status(), 'NoError')
  const mesh = m.getMesh()
  return { vertices: mesh.vertProperties, indices: mesh.triVerts }
}
function place(
  name: string,
  parts: ReturnType<typeof meshResource>[],
  min: V3,
  max: V3,
  x: number,
  y: number,
  supports = false,
) {
  const id = nextID++
  const w = max[0] - min[0],
    h = max[1] - min[1]
  assert.ok(x >= 8 && y >= 8 && x + w <= 212 && y + h <= 212)
  for (const p of footprints)
    assert.ok(x + w + 5 <= p.x || p.x + p.w + 5 <= x || y + h + 5 <= p.y || p.y + p.h + 5 <= y)
  footprints.push({ x, y, w, h })
  resources.push(
    `<object id="${id}" type="model" name="${name}"><components>${parts.map((p) => `<component objectid="${p.id}"/>`).join('')}</components></object>`,
  )
  items.push(
    `<item objectid="${id}" transform="1 0 0 0 1 0 0 0 1 ${number(x - min[0])} ${number(y - min[1])} ${number(-min[2])}"/>`,
  )
  const meta = (key: string, value: number | string) => `<metadata key="${key}" value="${value}"/>`
  settings.push(
    `<object id="${id}">${meta('name', name)}${meta('extruder', parts[0].filament)}${supports ? meta('enable_support', 1) : ''}${parts.map((p) => `<part id="${p.id}" subtype="normal_part">${meta('name', p.name)}${meta('extruder', p.filament)}</part>`).join('')}</object>`,
  )
  instances.push(
    `<model_instance>${meta('object_id', id)}${meta('instance_id', 0)}${meta('identify_id', items.length)}</model_instance>`,
  )
}

// Connected, square-ended digital numerals. Keep the 0.56 mm strokes
// inside the rigid bridge between the rear lip and the wall latch.
function inlay(height: number) {
  const digits: Record<string, string> = {
    0: 'abcdef',
    1: 'bc',
    2: 'abdeg',
    4: 'bcfg',
    6: 'acdefg',
    8: 'abcdefg',
  }
  const stroke = 0.56,
    width = 2.1,
    high = 3,
    gap = 0.6
  const mid = (high - stroke) / 2
  const segments: Record<string, [number, number, number, number]> = {
    a: [0, high - stroke, width, stroke],
    b: [width - stroke, mid, stroke, high - mid],
    c: [width - stroke, 0, stroke, mid + stroke],
    d: [0, 0, width, stroke],
    e: [0, 0, stroke, mid + stroke],
    f: [0, mid, stroke, high - mid],
    g: [0, mid, width, stroke],
  }
  const text = String(height)
  const left = -3.2 - (text.length * (width + gap) - gap) / 2
  const ink = [...text].flatMap((digit, i) =>
    [...digits[digit]].map((key) => {
      const [x, y, w, h] = segments[key]
      return c.box([w, h, 0.6], [left + i * (width + gap) + x, 0.3 + y, pinWidth - 0.6])
    }),
  )
  return c.union(...ink)
}

const localBody = new api.Manifold(
  new api.Mesh({ numProp: 3, vertProperties: body.vertices, triVerts: body.indices }),
)
const mountedRails: Manifold[] = []
for (let i = 0; i < 4; i++) {
  const name = '80 mm rail ' + (i + 1)
  place(
    name,
    [meshResource(name, printRail, black)],
    printRail.min,
    printRail.max,
    24 + 88 * (i % 2),
    16 + 40 * Math.floor(i / 2),
  )
  const installed = localBody.translate([i * 80, 12 - i * 4, 0])
  if (i) {
    const prev = mountedRails[i - 1]
    assert.ok(prev.intersect(installed).volume() < 0.001)
    const previousRail = { ...rail, x: (i - 1) * 80, y: 12 - (i - 1) * 4 }
    const nextRail = { ...rail, x: i * 80, y: 12 - i * 4 }
    const gap = dist(world(previousRail, model.outlet!.pos), world(nextRail, model.inlet!.pos))
    assert.ok(gap > 0 && gap < 0.11)
  }
  mountedRails.push(installed)
}
const tray = project.pieces[1]
const trayModel = withTray ? generate(api, tray, project.settings) : undefined
if (trayModel) {
  const trayBody = trayModel.parts![0]
  const solid = new api.Manifold(
    new api.Mesh({
      numProp: 3,
      vertProperties: trayBody.vertices,
      triVerts: trayBody.indices,
    }),
  )
  // The closed end gives the tray a broad flat base during printing.
  const upright = solid.rotate([0, 90, 0])
  const { min, max } = upright.boundingBox()
  place(
    'Catch tray',
    [meshResource('Catch tray', manifoldMesh(upright), black)],
    min,
    max,
    167,
    99,
    true,
  )
}
const allHeights = heights.concat(trayModel?.stations?.map((s) => s.height) ?? [])
for (const [i, height] of allHeights.entries()) {
  const { panel, hookFit } = project.settings
  const hook = directHook(c, height, panel, hookFit)
  const ink = inlay(height)
  assert.ok(ink.subtract(hook).volume() < 1e-5, 'inlay falls outside hook')
  const cut = c.cut(hook, ink)
  assert.equal(cut.decompose().length, 1)
  assert.ok(Math.abs(cut.volume() + ink.volume() - hook.volume()) < 1e-4)
  const parts = [
    meshResource('Hook body ' + height + ' mm', manifoldMesh(cut), white),
    meshResource('Mark ' + height + ' mm', manifoldMesh(ink), black),
  ]
  const { min, max } = hook.boundingBox()
  place(
    (i < heights.length ? 'V6 hook ' : 'Catch tray hook ' + (i - heights.length + 1) + ' - ') +
      height +
      ' mm',
    parts,
    min,
    max,
    withTray ? 9 + 31.7 * (i % 5) : 24 + 35 * (i % 4),
    98 + 52 * Math.floor(i / (withTray ? 5 : 4)),
  )

  if (i >= heights.length) continue

  // Seat every rail hook in the same slot row. Check nose bearing, spring
  // retention and released travel against the actual inclined rail.
  const row = Math.floor(i / 2),
    station = model.stations![i % 2]
  const at: V3 = [
    station.pivot[0] + pinWidth / 2 + row * 80,
    station.pivot[1] - station.height - ledge,
    0,
  ]
  const mounted = (travel: number) =>
    directHook(c, height, panel, hookFit, travel).rotate([0, -90, 0]).translate(at)
  const loaded = mounted(0.55),
    released = mounted(1.1),
    track = mountedRails[row]
  assert.ok(track.intersect(loaded).volume() < 0.001, 'seat ' + height)
  assert.ok(track.translate([0, -0.15, 0]).intersect(loaded).volume() > 0.01, 'bearing ' + height)
  assert.ok(track.translate([0, 1, 0]).intersect(loaded).volume() > 0.5, 'detent ' + height)
  for (let lift = 0; lift <= 12; lift += 0.25)
    assert.ok(
      track.translate([0, lift, 0]).intersect(released).volume() < 0.001,
      'release ' + height,
    )
}

const xml = '<?xml version="1.0" encoding="UTF-8"?>'
const modelXML =
  xml +
  `<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021"><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Title">Marbleworks V6 - four rails, ${withTray ? 'catch tray and ten' : 'eight'} marked hooks</metadata><resources><basematerials id="1"><base name="Black - rails and height marks" displaycolor="${colors[0]}FF"/><base name="White - hook bodies" displaycolor="${colors[1]}FF"/></basematerials>${resources.join('')}</resources><build>${items.join('')}</build></model>`
const plateSettings =
  xml +
  `<config>${settings.join('')}<plate><metadata key="plater_id" value="1"/>${instances.join('')}</plate></config>`
const files = {
  '[Content_Types].xml':
    xml +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/octet-stream"/></Types>',
  '_rels/.rels':
    xml +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
  '3D/3dmodel.model': modelXML,
  'Metadata/model_settings.config': plateSettings,
  'Metadata/project_settings.config': JSON.stringify({
    layer_height: '0.2',
    enable_support: '0',
    wall_loops: '3',
    use_relative_e_distances: '1',
    layer_change_gcode: 'G92 E0',
    printable_area: ['0x0', '220x0', '220x220', '0x220'],
    filament_colour: colors,
    filament_diameter: ['1.75', '1.75'],
    flush_volumes_matrix: ['0', '280', '280', '0'],
    flush_volumes_vector: ['140', '140', '140', '140'],
    filament_type: ['PLA', 'PLA'],
    filament_settings_id: ['Generic PLA', 'Generic PLA'],
  }),
}
writeFileSync(
  withTray
    ? 'static/feet/v6-four-rails-catch-tray.3mf'
    : 'static/feet/v6-four-rails-two-colour.3mf',
  zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), {
    level: 6,
    mtime: new Date(2026, 0, 1),
  }),
)
