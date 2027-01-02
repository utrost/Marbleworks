import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import Module from 'manifold-3d'
import { strFromU8, unzipSync } from 'fflate'
import { generate } from '../src/geometry'
import { makeExport } from '../src/export'
import {
  aligned,
  world,
  blank,
  directExample,
  heightGridExample,
  example,
  raceExample,
  rowExample,
  pegRaceExample,
  stuntExample,
  valleyExample,
  panelExample,
  piece,
  readProject,
  type V3,
} from '../src/model'
import { fitRailConnection, setHookHeights } from '../src/hookHeights'
import { directPair, sizeGrid } from '../src/panels'
import { intersecting, possibleOverlaps } from '../src/interference'
import { simulate } from '../src/simulation'

const api = await Module()
api.setup()

// Read meshes back from the slicer files, remove plate placement and compare
// volumes in both directions. Triangulation may differ on the same flat face.
function meshes(bytes: Uint8Array, halfTurn = false) {
  const xml = strFromU8(unzipSync(bytes)['3D/3dmodel.model'])
  return [...xml.matchAll(/<object [^>]+>(.*?)<\/object>/gs)]
    .map(([, object]) => {
      const xyz = [...object.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)].flatMap(
        ([, x, y, z]) => [Number(x), Number(y), Number(z)],
      )
      const faces = [...object.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)].flatMap(
        ([, a, b, c]) => [Number(a), Number(b), Number(c)],
      )
      const raw = new api.Manifold(
        new api.Mesh({
          numProp: 3,
          vertProperties: new Float32Array(xyz),
          triVerts: new Uint32Array(faces),
        }),
      )
      const rotated = raw.rotate([0, 0, halfTurn ? 180 : 0])
      const normalized = rotated.translate(rotated.boundingBox().min.map((v) => -v) as V3)
      raw.delete()
      rotated.delete()
      return normalized
    })
    .sort((a, b) => a.volume() - b.volume())
}

test('exported rail and both free-state hooks reproduce the physical fit references', () => {
  const p = directExample(),
    rail = p.pieces[0]
  const g = generate(api, rail, p.settings)
  for (const [mode, file] of [
    ['hardware', 'pair'],
    ['element', 'rail'],
  ] as const) {
    const reference = meshes(readFileSync('static/feet/direct-hook-v6-' + file + '.3mf'))
    const actual = meshes(makeExport(mode, p, { [rail.id]: g }, rail.id).bytes, mode === 'element')
    assert.equal(actual.length, reference.length)
    for (const [i, solid] of actual.entries()) {
      const extra = solid.subtract(reference[i]),
        missing = reference[i].subtract(solid)
      assert.ok(
        extra.volume() + missing.volume() < 0.02,
        file + ' mismatch in mm³: ' + (extra.volume() + missing.volume()),
      )
      for (const s of [extra, missing, solid, reference[i]]) s.delete()
    }
  }
})

test('V6 workshop seats on two slots, reverses incline with the same rail print and catches a marble', async () => {
  const p = directExample(),
    [rail, tray] = p.pieces
  const g = generate(api, rail, p.settings),
    end = generate(api, tray, p.settings)
  const stations = g.stations!
  assert.deepEqual(
    stations.map((s) => s.height),
    [2, 0],
  )
  assert.equal(stations[1].pivot[0] - stations[0].pivot[0], 40)
  assert.ok(aligned(rail, g, tray, end, false))
  const models = { [rail.id]: g, [tray.id]: end }
  assert.deepEqual(
    intersecting(
      api,
      possibleOverlaps(p.pieces, models),
      p.pieces.map((a) => ({ ...a, g: models[a.id] })),
    ),
    [],
  )
  const reverse = { ...rail, id: 'reverse', direction: -1 as const, x: 560 }
  const back = generate(api, reverse, p.settings)
  assert.deepEqual(
    back.stations!.map((s) => s.height),
    [0, 2],
  )
  assert.equal(g.parts![0].componentKey, back.parts![0].componentKey)
  const run = { ...p, pieces: [rail, reverse] }
  const files = unzipSync(makeExport('parts', run, { [rail.id]: g, [reverse.id]: back }, '').bytes)
  const list = strFromU8(files['parts-list.txt'])
  assert.match(list, /2 × Straight track with V6 sockets/)
  assert.match(list, /2 × V6 direct hook 2 mm/)
  assert.match(list, /A1 · \(/)
  assert.doesNotMatch(list, /wedge|keeper/)
  const sim = await simulate(p, { [rail.id]: g, [tray.id]: end })
  try {
    let f = sim.step()
    while (f.status === 'Rolling' && f.time < 8) f = sim.step()
    assert.equal(f.trays[0], tray.id)
  } finally {
    sim.free()
  }
})

test('direct-hook slots can span panels and imports require V6', () => {
  const legacy = blank()
  legacy.pieces = [piece('straight', 300, 300)]
  delete legacy.settings.directHooks
  assert.throws(() => readProject(legacy), /retired mount/)
  assert.throws(() => generate(api, legacy.pieces[0], legacy.settings), /retired mount/)
  assert.throws(() => makeExport('plates', legacy, {}, ''), /retired mount/)
  assert.equal(readProject(directExample()).settings.directHooks, 1)
  const s = sizeGrid({ ...blank().settings, columns: 4, rows: 2 })
  const sites = directPair(s, 760, 260, 120)
  assert.deepEqual(
    sites.map((site) => site.panel.id),
    ['A1', 'B1'],
  )
  assert.equal(sites[1].x - sites[0].x, 120)
})

test('all published examples have V6 hooks, clear mounts and aligned connections', () => {
  for (const build of [
    directExample,
    heightGridExample,
    example,
    raceExample,
    rowExample,
    pegRaceExample,
    stuntExample,
    valleyExample,
    panelExample,
  ]) {
    const p = readProject(build())
    const models = Object.fromEntries(p.pieces.map((a) => [a.id, generate(api, a, p.settings)]))
    const hardware = Object.values(models).flatMap((g) =>
      g.parts!.filter((part) => part.wallHardware),
    )
    assert.equal(hardware.length, p.pieces.length * 2, p.name)
    assert.ok(
      hardware.every((part) => part.label?.startsWith('V6 direct hook')),
      p.name,
    )
    assert.deepEqual(
      intersecting(
        api,
        possibleOverlaps(p.pieces, models),
        p.pieces.map((a) => ({ ...a, g: models[a.id] })),
      ),
      [],
      p.name,
    )
    for (const link of p.links) {
      const a = p.pieces.find((v) => v.id === link.from)!,
        b = p.pieces.find((v) => v.id === link.to)!
      assert.ok(aligned(a, models[a.id], b, models[b.id], link.drop, link.branch), p.name)
    }
    if (build === rowExample)
      assert.ok(
        Object.values(models).every((g) => g.stations!.every((s) => s.base.slots[0][1] === 300)),
      )
  }
})

test('V6 hook grid accepts every integer height, preserves slots, and rejects invalid imports', () => {
  const p = directExample()
  for (const a of p.pieces) {
    const initial = generate(api, a, p.settings).stations!.map((s) => s.base)
    for (let height = 0; height <= 15; height++) {
      const changed = setHookHeights(a, height, height)
      const g = generate(api, changed, p.settings)
      assert.deepEqual(
        g.stations!.map((s) => s.height),
        [height, height],
      )
      assert.deepEqual(
        g.stations!.map((s) => s.base),
        initial,
      )
      assert.equal(
        readProject({ ...p, pieces: [changed], links: [] }).pieces[0].shape.hookOutlet,
        height,
      )
    }
  }
  for (const key of ['hookInlet', 'hookOutlet']) {
    for (const value of [-1, 0.5, 16]) {
      const bad = structuredClone(p)
      bad.pieces[0].shape[key] = value
      assert.throws(() => readProject(bad), /dimensions/)
    }
  }
})

test('connecting four 80 mm rails raises the run on the same row and exports its actual hooks', async () => {
  const p = directExample()
  const [first, tray] = p.pieces
  p.pieces = [first]
  p.links = []
  for (let i = 1; i < 4; i++) {
    const last = p.pieces[i - 1]
    const g = generate(api, last, p.settings)
    const next = { ...first, id: 'rail-' + i }
    const model = generate(api, next, p.settings)
    const updates = fitRailConnection(
      p,
      next,
      model,
      model.inlet!.pos,
      world(last, g.outlet!.pos),
      last,
    )
    assert.ok(updates)
    p.pieces = [...p.pieces, next].map((a) => updates.get(a.id) ?? a)
    p.links.push({ from: last.id, to: next.id, drop: false })
  }
  tray.x += 240
  p.links.push({ from: p.pieces[3].id, to: tray.id, drop: false })
  p.pieces.push(tray)
  const models = Object.fromEntries(p.pieces.map((a) => [a.id, generate(api, a, p.settings)]))
  assert.deepEqual(
    p.pieces.map((a) => models[a.id].stations!.map((s) => s.height)),
    [
      [14, 12],
      [10, 8],
      [6, 4],
      [2, 0],
      [0, 0],
    ],
  )
  for (const [i, a] of p.pieces.slice(0, 4).entries()) {
    const next = p.pieces[i + 1]
    assert.ok(aligned(a, models[a.id], next, models[next.id], false))
  }
  const manifest = strFromU8(unzipSync(makeExport('parts', p, models, '').bytes)['parts-list.txt'])
  for (const height of [2, 4, 6, 8, 10, 12, 14])
    assert.ok(manifest.includes('1 × V6 direct hook ' + height + ' mm'))
  assert.ok(manifest.includes('3 × V6 direct hook 0 mm'))
  const sim = await simulate(p, models)
  try {
    let f = sim.step()
    while (f.status === 'Rolling' && f.time < 8) f = sim.step()
    assert.equal(f.trays[0], tray.id)
  } finally {
    sim.free()
  }
})

test('a fifth rail cannot connect when the hook grid is exhausted on that slot row', () => {
  const p = heightGridExample()
  p.pieces.pop()
  p.links.pop()
  const last = p.pieces[3]
  const end = generate(api, last, p.settings).outlet!
  const next = { ...last, id: 'rail-5' }
  const g = generate(api, next, p.settings)
  const before = structuredClone(p)
  assert.equal(fitRailConnection(p, next, g, g.inlet!.pos, world(last, end.pos), last), undefined)
  assert.deepEqual(p, before)
})
