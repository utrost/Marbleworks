import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import Module from 'manifold-3d'
import { unzipSync, strFromU8 } from 'fflate'
import { generateForMount as generate } from '../src/geometry'
import { makeExportForMount as makeExport } from '../src/export'
import {
  blank,
  catalog,
  convertToFeet,
  designKey,
  feetExample,
  pegRaceExample,
  piece,
  readProject,
  sideGripExample,
  stuntExample,
  type Geometry,
  type Kind,
} from './fixtures/legacy-model'
import { simulate } from '../src/simulation'
const api = await Module()
api.setup()
const mesh = (g: Geometry) =>
  new api.Manifold(new api.Mesh({ numProp: 3, vertProperties: g.vertices, triVerts: g.indices }))
test('every element seats on the same keeper and lifts clear of its own feet', () => {
  const s = { ...blank('compact').settings, sideGrip: 1 }
  let common: Float32Array | undefined
  for (const kind of Object.keys(catalog) as Kind[]) {
    const g = generate(api, piece(kind, 300, 300), s)
    const keepers = g.parts!.filter((q) => q.label === 'Top-release keeper')
    assert.equal(keepers.length, 2, kind)
    for (const k of keepers) {
      if (common) assert.deepEqual(k.printGeometry!.vertices, common)
      else common = k.printGeometry!.vertices
    }
    const parts = g.parts!.map((g) => ({ g, m: mesh(g) }))
    const fixed = api.Manifold.union(
      parts.filter((o) => o.g.wallHardware && o.g.label !== 'Top-release keeper').map((o) => o.m),
    )
    const body = api.Manifold.union(parts.filter((o) => !o.g.wallHardware).map((o) => o.m))
    for (let lift = 0; lift <= 10; lift += 0.5) {
      const moving = body.translate([0, lift, 0]),
        hit = moving.intersect(fixed)
      try {
        assert.ok(hit.volume() < 0.1, kind + ' at ' + lift + ' mm')
      } finally {
        hit.delete()
        moving.delete()
      }
    }
    fixed.delete()
    body.delete()
    parts.forEach((o) => o.m.delete())
  }
})
test('side trial uses exterior buttons, an upright print and removable positive retention', () => {
  const p = sideGripExample(),
    rail = p.pieces[0],
    g = generate(api, rail, p.settings)
  const body = g.parts![0],
    bare = body.printGeometry!
  const rear =
    rail.shape.offset - (p.settings.marble + p.settings.clearance) / 2 - p.settings.thickness
  assert.ok(Math.abs(bare.min[2] - (rear - 4.6)) < 1e-4)
  assert.equal(body.printFace, 'bottom')
  assert.ok(Math.abs(bare.min[1] + p.settings.thickness) < 1e-5)
  const lifted = mesh(body),
    inAir = lifted.translate([0, 2, 0])
  for (const cap of g.parts!.filter((q) => q.label === 'Top-release keeper')) {
    const keeper = mesh(cap),
      retained = inAir.intersect(keeper),
      seat = lifted.intersect(keeper)
    assert.ok(retained.volume() > 1 && seat.volume() < 0.01)
    seat.delete()
    retained.delete()
    keeper.delete()
  }
  lifted.delete()
  inAir.delete()
  const back = generate(api, { ...rail, direction: -1 }, p.settings)
  assert.deepEqual(bare.vertices, back.parts![0].printGeometry!.vertices)
  assert.equal(g.stations![0].fixed, true)
  assert.equal(back.stations![1].fixed, true)
  const files = unzipSync(readFileSync('tests/fixtures/wall-side-fit-kit.zip'))
  const xml = strFromU8(unzipSync(files['plate-1.3mf'])['3D/3dmodel.model'])
  assert.equal(xml.match(/<item /g)?.length, 6)
  assert.match(strFromU8(files['parts-list.txt']), /2 × Top-release keeper/)
  assert.match(strFromU8(files['individual/parts-list.txt']), /Sliding foot/)
  assert.equal(readProject(JSON.parse(strFromU8(files['project.json']))).settings.sideGrip, 1)
  const solo = makeExport('element', p, { [rail.id]: g }, rail.id)
  assert.ok(!strFromU8(unzipSync(solo.bytes)['3D/3dmodel.model']).includes('keeper'))
})
test('side conversion is explicit and retains the original geometry after switching back', () => {
  const old = feetExample()
  delete old.settings.sideGrip
  const p = readProject(old),
    a = p.pieces[0]
  assert.equal(p.settings.sideGrip, 0)
  const next = convertToFeet(p, true)
  assert.deepEqual(next.pieces, p.pieces)
  assert.notEqual(designKey(a, p.settings), designKey(a, next.settings))
  assert.equal(designKey(a, p.settings), designKey(a, convertToFeet(next).settings))
  assert.throws(
    () => generate(api, { ...a, shape: { ...a.shape, offset: 16 } }, next.settings),
    /more wall offset/,
  )
})
test('side grips preserve transfers through the trial, grand prix and stunt mechanisms', async () => {
  for (const factory of [sideGripExample, pegRaceExample, stuntExample]) {
    const p = factory()
    p.settings.sideGrip = 1
    const gs = Object.fromEntries(p.pieces.map((a) => [a.id, generate(api, a, p.settings)]))
    const sim = await simulate(p, gs)
    try {
      let f = sim.step()
      while (f.status === 'Rolling' && f.time < 15) f = sim.step()
      assert.match(
        f.status,
        factory === pegRaceExample ? /wins.*At finish.*At finish/ : /Caught in tray/,
      )
    } finally {
      sim.free()
    }
  }
})

test('the two printed trial feet can exchange seats and the same rail tilts the other way', () => {
  const p = sideGripExample(),
    [rail, tray] = p.pieces
  const g = generate(api, rail, p.settings)
  const [high, low] = g.stations!.map((s) => s.pivot)
  const mounted = mesh(g.parts![0])
  const center = mounted.translate([-low[0], -low[1], 0])
  const turned = center.rotate([0, 0, 2 * g.incline!])
  // The right-hand button now locates in the original high foot, moved
  // across the base by its 24 mm seat spacing.
  const reversed = turned.translate([high[0] + 24, high[1], 0])
  for (const [index, name] of ['Locating foot', 'Sliding foot'].entries()) {
    const raw = mesh(g.parts!.find((q) => q.label?.startsWith(name))!)
    const exchanged = raw.translate([index ? -24 : 24, 0, 0]),
      hit = exchanged.intersect(reversed)
    assert.ok(hit.volume() < 0.01, name)
    hit.delete()
    exchanged.delete()
    raw.delete()
  }
  const trayMesh = mesh(generate(api, tray, p.settings))
  const neighbor = trayMesh.translate([tray.x - rail.x, tray.y - rail.y, 0])
  for (let dy = 0; dy <= 10; dy++) {
    const raised = mounted.translate([0, dy, 0]),
      hit = raised.intersect(neighbor)
    assert.ok(hit.volume() < 0.1, 'trial rail clears adjacent catch at ' + dy + ' mm')
    hit.delete()
    raised.delete()
  }
  trayMesh.delete()
  neighbor.delete()
  reversed.delete()
  turned.delete()
  center.delete()
  mounted.delete()
})
