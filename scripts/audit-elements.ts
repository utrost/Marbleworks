// Exercise the shipped designs independently of the bundled layouts.
import assert from 'node:assert/strict'
import Module from 'manifold-3d'
import { strFromU8, unzipSync } from 'fflate'
import { blank, catalog, piece, world, type Kind, type Project } from '../src/model'
import { generateForMount as generate } from '../src/geometry'
import { makeExport } from '../src/export'
import { intersecting, possibleOverlaps } from '../src/interference'
import { simulate } from '../src/simulation'

const api = await Module()
api.setup()
const generateAll = (p: Project) =>
  Object.fromEntries(p.pieces.map((a) => [a.id, generate(api, a, p.settings)]))
const counts = []
for (const kind of Object.keys(catalog) as Kind[]) {
  const p = blank()
  const a = piece(kind, 300, 300)
  p.pieces = [a]
  const models = generateAll(p),
    file = makeExport('piece', p, models, a.id)
  const plates = file.name.endsWith('.3mf')
    ? [file.bytes]
    : Object.entries(unzipSync(file.bytes))
        .filter(([n]) => n.endsWith('.3mf'))
        .map(([, b]) => b)
  const items = plates.reduce(
    (n, plate) =>
      n + (strFromU8(unzipSync(plate)['3D/3dmodel.model']).match(/<item /g) || []).length,
    0,
  )
  if (items !== (models[a.id].parts?.length ?? 1)) throw Error(kind + ' lost print components')
  const g = models[a.id],
    old = generate(api, a, { ...p.settings, inlineFeet: 0, directHooks: 0 })
  const parts = g.parts!.map((g, i) => ({ ...a, id: String(i), g }))
  const clashes = intersecting(
    api,
    possibleOverlaps(parts, Object.fromEntries(parts.map((v) => [v.id, v.g]))),
    parts,
  )
  const height = (g: typeof old) => Math.round((g.max[1] - g.min[1]) * 10) / 10
  assert.equal(clashes.length, 0, kind + ' has overlapping parts')
  counts.push({
    element: catalog[kind].name,
    objects: items,
    plates: plates.length,
    previous: height(old),
    height: height(g),
    clashes: clashes.map(([i, j]) => parts[+i].g.label + ' / ' + parts[+j].g.label).join(', '),
  })
}
console.table(counts)

// A short start cup feeds each isolated passive piece on a steel wall. Center
// the receiving tray on its real outlet, reversing it for returning tracks.
const passive: Kind[] = [
  'straight',
  'drop',
  'turn',
  'wave',
  'spiral',
  'valley',
  'laneshift',
  'tunnel',
  'bridge',
  'stairs',
  'zigzag',
  'funnel',
]
for (const kind of passive) {
  const p = blank()
  Object.assign(p.settings, { skadis: 0, feet: 0, directHooks: 0, releaseCount: 1 })
  const a = piece(kind, 280, 340),
    g = generate(api, a, p.settings)
  const inlet = world(a, g.inlet!.pos),
    outlet = world(a, g.outlet!.pos)
  const start = piece('start'),
    tray = piece('catch')
  start.shape.offset = inlet[2]
  start.x = inlet[0] - start.shape.length
  start.y = inlet[1] + start.shape.fall + (kind === 'funnel' ? 12 : 0)
  tray.direction = g.outlet!.dir[0] < 0 ? -1 : 1
  tray.shape.offset = outlet[2]
  tray.x = outlet[0] - (kind === 'funnel' ? tray.shape.length / 2 : 0)
  tray.y = outlet[1] - (kind === 'funnel' ? 20 : 0)
  p.pieces = [start, a, tray]
  const sim = await simulate(p, generateAll(p))
  try {
    let f = sim.step()
    while (f.status === 'Rolling' && f.time < 8) f = sim.step()
    assert.equal(f.trays[0], tray.id, kind + ' missed its receiver')
    console.log(
      catalog[kind].name,
      f.status,
      f.time.toFixed(2) + ' s',
      f.trays[0] === tray.id ? 'receiver confirmed' : '',
    )
  } finally {
    sim.free()
  }
}

// Two simultaneous marbles share the same receiver. Sample running order only
// in the bowl, with a 1 mm deadband to exclude ties and numerical jitter.
{
  const p = blank()
  const bowl = piece('race', 250, 300),
    tray = piece('catch', bowl.x + bowl.shape.length, bowl.y - bowl.shape.fall)
  tray.shape.offset = bowl.shape.offset
  p.pieces = [bowl, tray]
  const sim = await simulate(p, generateAll(p))
  try {
    let f = sim.step(),
      leader = 0,
      exchanges = 0
    while (f.status === 'Rolling' && f.time < 8) {
      if (
        f.following.length &&
        [f.point, f.following[0]].every((v) => v[0] >= bowl.x && v[0] <= tray.x)
      ) {
        const distance = f.point[0] - f.following[0][0]
        if (Math.abs(distance) > 1) {
          const ahead = Math.sign(distance)
          if (leader && leader !== ahead) exchanges++
          leader = ahead
        }
      }
      f = sim.step()
    }
    assert.deepEqual(f.trays, [tray.id, tray.id])
    console.log('Overtaking bowl:', f.status, '· lead changes in chamber:', exchanges)
  } finally {
    sim.free()
  }
}
