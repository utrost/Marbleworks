import { test } from 'node:test'
import assert from 'node:assert/strict'
import Module from 'manifold-3d'
import { unzipSync, strFromU8 } from 'fflate'
import { Ray, Vector3 } from 'three'
import {
  aligned,
  blank,
  feetExample,
  panelExample,
  gridFields,
  mountingSettings,
  convertToFeet,
  catalog,
  compatible,
  designKey,
  example,
  raceExample,
  valleyExample,
  rowExample,
  pegRaceExample,
  stuntExample,
  boardSlots,
  piece,
  readProject,
  type Geometry,
  type Kind,
  type Project,
} from './fixtures/legacy-model'
import { panelLayout, sizeGrid } from '../src/panels'
import { generateForMount as generate } from '../src/geometry'
import { simulate } from '../src/simulation'
import { makeExportForMount as makeExport, pack, sizeOf } from '../src/export'
import { possibleOverlaps, intersecting } from '../src/interference'
const api = await Module()
api.setup()
const project = example(),
  settings = project.settings
const modelsFor = (p: Project) =>
  Object.fromEntries(p.pieces.map((a) => [a.id, generate(api, a, p.settings)]))
const models = modelsFor(project)
test('joined seams clear one another and coincident mounts are flagged', () => {
  const pairCheck = (p: Project, gs: typeof models) =>
    intersecting(
      api,
      possibleOverlaps(p.pieces, gs),
      p.pieces.map((a) => ({ ...a, g: gs[a.id] })),
    )
  assert.deepEqual(pairCheck(project, models), [])
  const copy = { ...project.pieces[0], id: 'copy' },
    p = { ...project, pieces: [...project.pieces, copy] }
  assert.ok(
    pairCheck(p, { ...models, copy: models[project.pieces[0].id] }).some(
      (pair) => pair.includes('copy') && pair.includes(project.pieces[0].id),
    ),
  )
})
function checkSolid(g: Geometry) {
  if (g.parts) {
    g.parts.forEach(checkSolid)
    return
  }
  const solid = new api.Manifold(
    new api.Mesh({ numProp: 3, vertProperties: g.vertices, triVerts: g.indices }),
  )
  const shells = solid.decompose()
  try {
    assert.equal(solid.status(), 'NoError')
    assert.equal(shells.length, 1)
    assert.ok(solid.volume() > 0)
    const edges = new Map<string, number>()
    for (let i = 0; i < g.indices.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const a = g.indices[i + k],
          b = g.indices[i + ((k + 1) % 3)],
          id = Math.min(a, b) + '-' + Math.max(a, b)
        edges.set(id, (edges.get(id) ?? 0) + (a < b ? 1 : -1))
      }
    assert.ok(
      [...edges.values()].every((n) => n === 0),
      'all oriented triangle edges close',
    )
  } finally {
    shells.forEach((s) => s.delete())
    solid.delete()
  }
}
function backDepth(g: Geometry, x: number, y: number) {
  const ray = new Ray(new Vector3(x, y, -1), new Vector3(0, 0, 1)),
    v = new Vector3()
  let depth = Infinity
  for (let i = 0; i < g.indices.length; i += 3) {
    const vs = [0, 1, 2].map((j) => new Vector3().fromArray(g.vertices, g.indices[i + j] * 3))
    if (ray.intersectTriangle(vs[0], vs[1], vs[2], false, v)) depth = Math.min(depth, v.z)
  }
  return depth
}
for (const kind of Object.keys(catalog) as Kind[])
  test(kind + ' default, dimensional limits, and rear magnet pockets', () => {
    const a = piece(kind),
      assembly = generate(api, a, settings),
      g = assembly.parts?.[0] ?? assembly
    checkSolid(assembly)
    assert.ok(Math.abs(g.min[2]) < 0.0001)
    const rear: number[][] = []
    for (let i = 0; i < g.vertices.length; i += 3)
      if (Math.abs(g.vertices[i + 2]) < 0.0001) rear.push([g.vertices[i], g.vertices[i + 1]])
    const xs = rear.map((v) => v[0]),
      ys = rear.map((v) => v[1]),
      cx = (Math.max(...xs) + Math.min(...xs)) / 2,
      cy = (Math.max(...ys) + Math.min(...ys)) / 2
    for (const x of [cx - settings.spacing / 2, cx + settings.spacing / 2]) {
      assert.ok(Math.abs(backDepth(g, x, cy) - settings.magnetDepth) < 0.002)
      assert.ok(
        Math.abs(
          backDepth(g, x + (settings.magnet + settings.fit) / 2 - 0.2, cy) - settings.magnetDepth,
        ) < 0.002,
      )
      assert.ok(Math.abs(backDepth(g, x + (settings.magnet + settings.fit) / 2 + 0.2, cy)) < 0.002)
    }
    for (const f of catalog[kind].fields)
      for (const v of [f.min, f.max]) {
        const b = { ...a, shape: { ...a.shape, [f.key]: v } }
        if (
          kind === 'zigzag' &&
          b.shape.length ** 2 / (2 * Math.PI ** 2 * b.shape.amplitude * b.shape.cycles ** 2) <= 11.4
        ) {
          assert.throws(() => generate(api, b, settings), /bends overlap/)
          if (f.key === 'length') b.shape.cycles = 1
          else b.shape.length = 220
        }
        if (
          (kind === 'start' || kind === 'catch') &&
          b.shape.width / 2 + settings.thickness >= b.shape.offset
        ) {
          assert.throws(() => generate(api, b, settings), /intersects the wall/)
          b.shape.offset = b.shape.width / 2 + settings.thickness + 2
        }
        if (
          kind === 'bridge' &&
          b.shape.length - b.shape.span < 2 * Math.sqrt(6 * b.shape.stand * 11.4)
        ) {
          assert.throws(() => generate(api, b, settings), /bridge length/)
          b.shape.span = 20
          b.shape.stand = 20
        }
        if (kind === 'race' && b.shape.lanes < 18) b.overrides = { marble: 12 }
        if (kind === 'lift' && b.shape.pitch < 20.6) b.overrides = { marble: 12 }
        if (
          kind === 'lift' &&
          b.shape.height <= 2 * b.shape.pitch + 1.55 * (b.overrides.marble ?? 16) + 30
        ) {
          assert.throws(() => generate(api, b, settings), /lift height/)
          if (f.key === 'height') {
            b.shape.pitch = 18
            b.overrides = { marble: 12 }
          } else b.shape.height = 180
        }
        checkSolid(generate(api, b, settings))
      }
  })
test('Legacy SKÅDIS hooks register to real slot pairs; the removable pieces export independently', () => {
  const p = blank('compact')
  p.settings.feet = 0
  for (const kind of Object.keys(catalog) as Kind[]) {
    const a = piece(kind, 300, 300),
      g = generate(api, a, p.settings)
    checkSolid(g)
    const bracket = g.parts!.find((part) => part.label === 'SKÅDIS two-hook bracket')!
    const left = bracket.min[0] + 4.5 + a.x,
      right = left + 40
    // Measure both hook centers on a cross-section through the panel.
    const through: number[][] = []
    for (let i = 0; i < bracket.vertices.length; i += 3)
      if (bracket.vertices[i + 2] < -5)
        through.push([bracket.vertices[i] + a.x, bracket.vertices[i + 1] + a.y])
    assert.ok(through.length > 0)
    assert.ok(
      boardSlots(p.settings).some(
        ([x, y]) =>
          Math.abs(x - left) < 0.001 &&
          through.some((v) => Math.abs(v[1] - (y - 11.3)) < 0.001) &&
          boardSlots(p.settings).some((s) => s[0] === right && s[1] === y),
      ),
    )
    const components = g.parts!.map((g, i) => ({ id: String(i), x: 0, y: 0, g })),
      models = Object.fromEntries(components.map((v) => [v.id, v.g]))
    assert.deepEqual(
      intersecting(
        api,
        possibleOverlaps(
          components.map((v) => ({ ...a, id: v.id, x: 0, y: 0 })),
          models,
        ),
        components,
      ),
      [],
      kind + ' components clear each other',
    )
    const archive = unzipSync(makeExport('plates', { ...p, pieces: [a] }, { [a.id]: g }, '').bytes)
    const count = Object.entries(archive)
      .filter(([k]) => k.endsWith('.3mf'))
      .reduce(
        (n, [, bytes]) =>
          n + (strFromU8(unzipSync(bytes)['3D/3dmodel.model']).match(/<item /g) ?? []).length,
        0,
      )
    assert.equal(count, g.parts!.length)
  }
})
test('race flips its passive paddle twice and the two marbles settle in separate catch trays', async () => {
  const p = raceExample(),
    gs = modelsFor(p)
  for (const l of p.links) {
    const a = p.pieces.find((v) => v.id === l.from)!,
      b = p.pieces.find((v) => v.id === l.to)!
    assert.ok(aligned(a, gs[a.id], b, gs[b.id], false, l.branch))
  }
  assert.deepEqual(
    intersecting(
      api,
      possibleOverlaps(p.pieces, gs),
      p.pieces.map((a) => ({ ...a, g: gs[a.id] })),
    ),
    [],
  )
  const sim = await simulate(p, gs)
  try {
    let frame = sim.step(),
      minimum = 1
    while (frame.status === 'Rolling' && frame.time < 10) {
      frame = sim.step()
      minimum = Math.min(minimum, frame.angles[p.pieces[0].id])
    }
    assert.ok(minimum < -0.3 && frame.angles[p.pieces[0].id] > 0.3)
    assert.equal(new Set(frame.trays).size, 2)
    assert.ok(frame.trays.every((id) => id && p.pieces.find((a) => a.id === id)?.kind === 'catch'))
    assert.match(frame.status, /Amber · Caught in tray \/ Blue · Caught in tray/)
  } finally {
    sim.free()
  }
  const legacy = example()
  delete legacy.settings.skadis
  assert.equal(readProject(legacy).settings.skadis, 0)
})
test('default screw feeds an elevated catch tray through its printed discharge', async () => {
  const p = blank('compact')
  p.settings.releaseCount = 1
  const lift = piece('lift', 280, 250),
    g = generate(api, lift, p.settings),
    end = g.outlet!.pos
  const tray = piece('catch', lift.x + end[0], lift.y + end[1])
  tray.shape.offset = end[2]
  p.pieces = [lift, tray]
  const sim = await simulate(p, { [lift.id]: g, [tray.id]: generate(api, tray, p.settings) })
  try {
    let frame = sim.step(),
      top = frame.point[1]
    while (frame.status === 'Rolling' && frame.time < 40) {
      frame = sim.step()
      top = Math.max(top, frame.point[1])
    }
    assert.ok(top > lift.y + lift.shape.height * 0.72)
    assert.equal(frame.status, 'Caught in tray')
    assert.equal(frame.tray, tray.id)
  } finally {
    sim.free()
  }
})
test('bucket holds the first marble and tips under the second', async () => {
  const p = blank('compact'),
    a = piece('bucket', 260, 260)
  p.pieces = [a]
  const sim = await simulate(p, modelsFor(p))
  try {
    let frame = sim.step(),
      min = 0
    while (frame.time < 1) {
      frame = sim.step()
      min = Math.min(min, frame.angles[a.id])
    }
    assert.ok(min > -0.4 && Math.abs(frame.angles[a.id]) < 0.02)
    assert.ok(frame.point[0] < a.x + a.shape.pivot && frame.point[1] > a.y - 20)
    while (frame.status === 'Rolling' && frame.time < 4) {
      frame = sim.step()
      min = Math.min(min, frame.angles[a.id])
    }
    assert.ok(min < -0.9)
    assert.ok(frame.point[0] > a.x + a.shape.pivot)
  } finally {
    sim.free()
  }
})
test('project hardware inheritance, compatibility checks, and file round trip', () => {
  const p = example(),
    src = p.pieces[0],
    track = p.pieces[1],
    old = generate(api, track, p.settings)
  track.overrides = { marble: 16, count: 3 }
  p.settings.marble = 20
  const altered = generate(api, src, p.settings),
    fixed = generate(api, track, p.settings)
  assert.equal(altered.outlet!.width, 22)
  assert.equal(fixed.inlet!.width, 18)
  assert.equal(compatible(altered.outlet!, fixed.inlet!), false)
  assert.ok(fixed.volume > old.volume)
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(p))), p)
  assert.throws(() => readProject({ ...p, pieces: [{ ...track, shape: {} }] }), /dimensions/)
  const small = piece('spiral')
  small.overrides.marble = 30
  small.shape.pitch = 24
  assert.throws(() => generate(api, small, settings), /headroom/)
  const funnel = piece('funnel')
  funnel.overrides.marble = 25
  assert.throws(() => generate(api, funnel, settings), /Outlet diameter/)
})
test('reference run connects and settles in the tray; separated seam loses the marble', async () => {
  for (const l of project.links) {
    const a = project.pieces.find((p) => p.id === l.from)!,
      b = project.pieces.find((p) => p.id === l.to)!
    assert.ok(aligned(a, models[a.id], b, models[b.id], false))
  }
  async function run(p: Project) {
    const sim = await simulate(p, models)
    try {
      for (let i = 0; i < 14410; i++) {
        const f = sim.step()
        if (f.status !== 'Rolling') return f.status
      }
    } finally {
      sim.free()
    }
  }
  assert.equal(await run(project), 'Caught in tray')
  const broken = structuredClone(project),
    tray = broken.pieces.at(-1)!,
    feed = broken.pieces.at(-2)!
  tray.x -= 180
  assert.equal(aligned(feed, models[feed.id], tray, models[tray.id], false), false)
  assert.equal(await run(broken), 'Left the run')
})
test('single, deduplicated and packed 3MF exports agree with the print geometry', () => {
  const p = structuredClone(project)
  p.settings.bedX = 175
  p.settings.bedY = 120
  const repeat = { ...p.pieces[1], id: 'copy' }
  p.pieces.push(repeat)
  const gs = { ...models, copy: models[p.pieces[1].id] },
    plates = pack(p, p.pieces, gs)
  assert.ok(plates.length > 1)
  assert.equal(plates.flat().length, 8)
  const parts = unzipSync(makeExport('parts', p, gs, '').bytes)
  assert.equal(
    Object.keys(parts).filter((k) => k.endsWith('.3mf')).length,
    new Set(p.pieces.map((a) => designKey(a, p.settings))).size,
  )
  assert.match(strFromU8(parts['parts-list.txt']), /16 × 10 × 3 mm/)
  const single = unzipSync(makeExport('piece', p, gs, repeat.id).bytes)
  assert.match(strFromU8(single['3D/3dmodel.model']), /unit="millimeter"/)
  const zip = unzipSync(makeExport('plates', p, gs, '').bytes)
  for (const [i, plate] of plates.entries()) {
    const xml = strFromU8(unzipSync(zip['plate-' + (i + 1) + '.3mf'])['3D/3dmodel.model'])
    assert.equal([...xml.matchAll(/<item /g)].length, plate.length)
    const footprints = plate.map((item) => {
      const [w, h] = sizeOf(item.g)
      return [item.x, item.y, item.x + (item.rot ? h : w), item.y + (item.rot ? w : h)]
    })
    for (const [i, a] of footprints.entries()) {
      assert.ok(a[0] >= 8 && a[1] >= 8 && a[2] <= 167 && a[3] <= 112)
      for (const b of footprints.slice(i + 1))
        assert.ok(
          a[2] + 7.99 <= b[0] || b[2] + 7.99 <= a[0] || a[3] + 7.99 <= b[1] || b[3] + 7.99 <= a[1],
        )
    }
  }
  assert.throws(
    () =>
      makeExport('piece', { ...p, settings: { ...p.settings, bedX: 60, bedY: 60 } }, gs, repeat.id),
    /exceeds the build volume/,
  )
  assert.throws(() => makeExport('plates', blank('compact'), {}, ''), /Choose an element/)
})

test('Valley run transfers through the dip, lane shift and tunnel into the tray', async () => {
  const p = valleyExample()
  const gs = modelsFor(p)
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(p))), p)
  for (const [i, track] of p.pieces.slice(1).entries()) {
    const prev = p.pieces[i]
    assert.ok(aligned(prev, gs[prev.id], track, gs[track.id], false))
  }
  assert.deepEqual(
    intersecting(
      api,
      possibleOverlaps(p.pieces, gs),
      p.pieces.map((a) => ({ ...a, g: gs[a.id] })),
    ),
    [],
  )
  const sim = await simulate(p, gs)
  try {
    let status = 'Rolling'
    for (let i = 0; i < 14410 && status === 'Rolling'; i++) status = sim.step().status
    assert.equal(status, 'Caught in tray')
  } finally {
    sim.free()
  }
  const shift = p.pieces[2]
  const reverse = generate(
    api,
    {
      ...shift,
      inward: true,
      direction: -1,
      shape: { ...shift.shape, offset: shift.shape.offset + shift.shape.shift },
    },
    p.settings,
  )
  assert.equal(reverse.outlet!.pos[2], shift.shape.offset)
  assert.equal(reverse.outlet!.pos[0], -shift.shape.length)
})

test('Grand Prix releases a pair from a closed gate and latches either finish lane', async () => {
  for (const pattern of [0, 1]) {
    const p = pegRaceExample()
    const [gate, maze, flag] = p.pieces
    maze.shape.pattern = pattern
    const gs = modelsFor(p)
    assert.deepEqual(readProject(JSON.parse(JSON.stringify(p))), p)
    assert.ok(aligned(gate, gs[gate.id], maze, gs[maze.id], false))
    assert.ok(aligned(maze, gs[maze.id], flag, gs[flag.id], false))
    assert.deepEqual(
      intersecting(
        api,
        possibleOverlaps(p.pieces, gs),
        p.pieces.map((a) => ({ ...a, g: gs[a.id] })),
      ),
      [],
    )
    const sim = await simulate(p, gs)
    try {
      let f = sim.step(),
        latched = 0
      assert.equal(f.following.length, 1)
      const deviations = [0, 0]
      while (f.time < 5 && f.status === 'Rolling') {
        if (f.time < 0.25) {
          assert.equal(f.angles[gate.id], 0)
          assert.ok(Math.max(f.point[0], f.following[0][0]) < gate.x + gate.shape.length * 0.58)
        }
        for (const [i, v] of [f.point, f.following[0]].entries()) {
          if (v[0] > maze.x && v[0] < flag.x)
            deviations[i] = Math.max(
              deviations[i],
              Math.abs(v[2] - maze.shape.offset - ((i ? 1 : -1) * maze.shape.lanes) / 2),
            )
        }
        if (f.angles[flag.id + '.pin'] > 0) {
          if (latched) assert.equal(f.angles[flag.id], latched)
          latched = f.angles[flag.id]
        }
        f = sim.step()
      }
      assert.ok(deviations.every((d) => d > 8))
      assert.equal(
        f.status,
        (pattern ? 'Front' : 'Rear') + ' lane wins · Amber · At finish / Blue · At finish',
      )
      assert.ok(Math.abs(latched) > 0.35)
      assert.ok(f.times.every((v) => v > 0.25))
      assert.equal(f.angles[gate.id], p.settings.marble + gate.shape.travel)
    } finally {
      sim.free()
    }
  }
})

test('stunt run rounds the crown, turns the wheel, reveals a letter, and catches the marble', async () => {
  const p = stuntExample(),
    gs = modelsFor(p)
  const [loop, wheel, letter, tray] = p.pieces
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(p))), p)
  for (const [i, l] of p.links.entries())
    assert.ok(aligned(p.pieces[i], gs[l.from], p.pieces[i + 1], gs[l.to], false))
  assert.deepEqual(
    intersecting(
      api,
      possibleOverlaps(p.pieces, gs),
      p.pieces.map((a) => ({ ...a, g: gs[a.id] })),
    ),
    [],
  )
  const sim = await simulate(p, gs)
  try {
    let f = sim.step(),
      leftSide = false,
      crown = false,
      wheelTravel = 0
    while (f.status === 'Rolling' && f.time < 10) {
      f = sim.step()
      const [x, y, z] = f.point
      if (
        Math.abs(x - loop.x - loop.shape.lead) < 7 &&
        y > loop.y - loop.shape.drop + 2 * loop.shape.radius - 13 &&
        z > loop.shape.offset + 6
      )
        crown = true
      if (crown && x < loop.x + loop.shape.lead - 12) leftSide = true
      wheelTravel = Math.max(wheelTravel, Math.abs(f.angles[wheel.id]))
    }
    assert.ok(crown && leftSide)
    assert.ok(wheelTravel > 1.5)
    assert.ok(f.angles[letter.id] > 1.31)
    assert.equal(f.trays[0], tray.id)
    assert.equal(f.status, 'Caught in tray')
  } finally {
    sim.free()
  }
})
test('all twenty-six flip tiles export as distinct printable letters', () => {
  const p = stuntExample(),
    tile = p.pieces[2],
    signatures = new Set<string>()
  for (let i = 0; i < 26; i++) {
    tile.shape.letter = i
    const g = generate(api, tile, p.settings),
      body = g.parts!.find((v) => v.label?.startsWith('Flip tile'))!
    checkSolid(body)
    assert.equal(body.label, 'Flip tile ' + String.fromCharCode(65 + i))
    signatures.add(Array.from(body.vertices).join(','))
  }
  assert.equal(signatures.size, 26)
})

test('universal feet register, separate, and hold each element on two grip clips', () => {
  const p = blank('compact')
  for (const kind of Object.keys(catalog) as Kind[]) {
    const track = piece(kind, 300, 300),
      g = generate(api, track, p.settings)
    checkSolid(g)
    const slots = boardSlots(p.settings)
    for (const s of g.stations!)
      for (const [x, y] of s.slots)
        assert.ok(
          slots.some(
            (v) => Math.abs(v[0] - x - track.x) < 1e-6 && Math.abs(v[1] - y - track.y) < 1e-6,
          ),
        )
    assert.equal(g.stations!.length, 2)
    if (kind === 'funnel' || kind === 'lift') {
      assert.ok(g.stations!.every((s) => s.fixed && !s.compact))
      assert.equal(new Set(g.stations!.flatMap((s) => s.slots.map((v) => v.join(',')))).size, 4)
    }
    const items = g.parts!.map((g, i) => ({ x: 0, y: 0, id: String(i), g }))
    assert.deepEqual(
      intersecting(
        api,
        possibleOverlaps(
          items.map((a) => ({ ...track, ...a })),
          Object.fromEntries(items.map((a) => [a.id, a.g])),
        ),
        items,
      ),
      [],
      kind,
    )
  }
})
test('universal straight swaps physical feet, keeps a single print and rolls across the seam', async () => {
  const p = feetExample(),
    [one, two, tray] = p.pieces,
    gs = modelsFor(p),
    first = gs[one.id]
  assert.deepEqual(
    first.stations!.map((s) => s.height),
    [6, 0],
  )
  assert.ok(Math.abs(first.stations![1].pivot[0] - first.stations![0].pivot[0] - 120) < 1e-8)
  const reversed = { ...one, x: one.x + first.outlet!.pos[0], direction: -1 as const }
  const back = generate(api, reversed, p.settings)
  assert.deepEqual(
    back.stations!.map((s) => s.height),
    [0, 6],
  )
  const keys = (g: Geometry) => g.parts!.map((part) => part.componentKey).sort()
  assert.deepEqual(keys(first), keys(back))
  assert.deepEqual(first.parts![0].printGeometry!.vertices, back.parts![0].printGeometry!.vertices)
  const unique = unzipSync(makeExport('parts', p, gs, '').bytes)
  assert.match(strFromU8(unique['parts-list.txt']), /2 × Straight track with grip edge/)
  assert.equal(
    Object.keys(unique).filter((n) => n.includes('straight-track-with-grip-edge')).length,
    1,
  )
  assert.deepEqual(
    intersecting(
      api,
      possibleOverlaps(p.pieces, gs),
      p.pieces.map((a) => ({ ...a, g: gs[a.id] })),
    ),
    [],
  )
  assert.ok(aligned(one, first, two, gs[two.id], false))
  const sim = await simulate(p, gs)
  try {
    let frame = sim.step()
    while (frame.status === 'Rolling' && frame.time < 12) frame = sim.step()
    assert.equal(frame.trays[0], tray.id)
    assert.equal(frame.status, 'Caught in tray')
  } finally {
    sim.free()
  }
  const short = { ...one, shape: { ...one.shape, length: 40 } }
  const small = generate(api, short, p.settings)
  assert.ok(small.stations!.every((s) => s.compact))
  assert.equal(small.parts!.filter((g) => g.label === 'Twin-seat wall base').length, 1)
  assert.equal(small.parts!.filter((g) => g.label?.startsWith('Row foot')).length, 2)
  const old = valleyExample()
  delete old.settings.feet
  const loaded = readProject(old)
  assert.equal(loaded.settings.feet, 0)
  const migrated = convertToFeet(loaded)
  assert.equal(migrated.settings.feet, 1)
  assert.equal(loaded.settings.feet, 0)
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(p))), p)
})

test('panel grids migrate, round-trip and restart the stagger at every lower-left corner', () => {
  const old = blank('compact')
  for (const field of gridFields) delete old.settings[field.key]
  Object.assign(old.settings, { wallW: 709, wallH: 481, gridX: 13, gridY: 17 })
  const single = readProject(old).settings
  assert.deepEqual(panelLayout(single), [{ id: 'A1', x: 0, y: 0, width: 709, height: 481 }])
  assert.deepEqual([single.gapX, single.gapY, single.gridX, single.gridY], [0, 0, 13, 17])
  const local = boardSlots(single)
  assert.deepEqual(local.filter((v) => v[0] < 50).slice(0, 2), [
    [13, 17, 0],
    [33, 37, 0],
  ])
  for (const gap of [0, 10]) {
    const s = sizeGrid({ ...single, columns: 4, rows: 2, gapX: gap, gapY: gap })
    const slots = boardSlots(s)
    assert.equal(slots.length, 8 * local.length)
    const panels = panelLayout(s)
    assert.deepEqual(
      panels.map((p) => p.id),
      ['A1', 'B1', 'C1', 'D1', 'A2', 'B2', 'C2', 'D2'],
    )
    for (const [i, p] of panels.entries()) {
      assert.equal(p.x, (i % 4) * (709 + gap))
      assert.equal(p.y, Math.floor(i / 4) * (481 + gap))
      assert.deepEqual(
        slots.slice(i * local.length, (i + 1) * local.length),
        local.map(([x, y, z]) => [x + p.x, y + p.y, z]),
      )
    }
    const p = panelExample()
    p.settings = sizeGrid({ ...p.settings, gapX: gap, gapY: gap })
    assert.deepEqual([p.settings.wallW, p.settings.wallH], gap ? [3070, 1130] : [3040, 1120])
    assert.deepEqual(readProject(JSON.parse(JSON.stringify(p))), p)
    assert.notEqual(
      designKey(p.pieces[0], p.settings),
      designKey(p.pieces[0], { ...p.settings, rows: 1, panelH: p.settings.wallH }),
    )
  }
  assert.throws(() => readProject({ ...old, settings: { ...single, columns: 2.5 } }), /panel grid/)
  const steel = example()
  for (const field of gridFields) delete steel.settings[field.key]
  const before = structuredClone(steel.settings)
  const restored = readProject(steel)
  for (const key of Object.keys(before)) assert.equal(restored.settings[key], before[key])
})

test('two rails cross the panel seam on separate bases and export one rail design', async () => {
  for (const gap of [0, 10]) {
    const p = panelExample(),
      [rail, next, tray] = p.pieces
    p.settings = sizeGrid({ ...p.settings, gapX: gap, gapY: gap })
    const gs = modelsFor(p)
    assert.deepEqual(
      gs[rail.id].stations!.map((s) => s.base.panel),
      ['A1', 'B1'],
    )
    const panels = panelLayout(p.settings)
    for (const a of p.pieces)
      for (const station of gs[a.id].stations!) {
        const base = station.base,
          panel = panels.find((x) => x.id === base.panel)!
        assert.deepEqual(
          base.slots,
          station.slots.map(([x, y, z]) => [x + a.x - panel.x, y + a.y - panel.y, z]),
        )
        const [[x, y], [right]] = base.slots
        assert.equal(right - x, 40)
        assert.ok(x >= 4.5 && right + 4.5 <= panel.width && y >= 20 && y + 5 <= panel.height)
      }
    assert.ok(aligned(rail, gs[rail.id], next, gs[next.id], false))
    assert.deepEqual(
      intersecting(
        api,
        possibleOverlaps(p.pieces, gs),
        p.pieces.map((a) => ({ ...a, g: gs[a.id] })),
      ),
      [],
    )
    for (const mode of ['plates', 'parts'] as const) {
      const files = unzipSync(makeExport(mode, p, gs, '').bytes)
      const list = strFromU8(files['parts-list.txt'])
      assert.match(list, /2 × Straight track with grip edge/)
      assert.match(list, /1\. Straight track\n  A1 · \([\d., ]+\).*\n  B1 · \([\d., ]+\)/)
      if (mode === 'parts')
        assert.equal(
          Object.keys(files).filter((n) => n.includes('straight-track-with-grip-edge')).length,
          1,
        )
    }
    const sim = await simulate(p, gs)
    try {
      let frame = sim.step(),
        crossed = false
      while (frame.status === 'Rolling' && frame.time < 12) {
        frame = sim.step()
        if (frame.point[0] > 760 + gap) crossed = true
      }
      assert.ok(crossed)
      assert.equal(frame.trays[0], tray.id)
      assert.equal(frame.status, 'Caught in tray')
    } finally {
      sim.free()
    }
  }
})

test('compact carriers and legacy brackets relocate or report the inaccessible seam', () => {
  for (const feet of [0, 1]) {
    const s = sizeGrid({ ...blank('compact').settings, columns: 4, rows: 2, gapX: 10, gapY: 10, feet })
    const a = piece('straight', 741, 300)
    a.shape.length = 40
    const g = generate(api, a, s)
    const base = feet ? g.stations![0].base : g.legacyBase!
    assert.ok(['A1', 'B1'].includes(base.panel))
    if (feet) assert.deepEqual(g.stations![1].base, base)
    const [[left, y], [right]] = base.slots
    assert.ok(left >= 4.5 && right <= s.panelW - 4.5 && y >= 20 && y <= s.panelH - 5)
    const archive = unzipSync(
      makeExport('parts', { ...blank('compact'), settings: s, pieces: [a] }, { [a.id]: g }, '').bytes,
    )
    assert.ok(
      strFromU8(archive['parts-list.txt']).includes(base.panel + ' · (' + left + ', ' + y + ')'),
    )
    const wide = sizeGrid({ ...s, gapX: 400, gapY: 400 })
    for (const [x, y, msg] of [
      [940, 300, /seam between A1 and B1/],
      [250, 760, /seam between A1 and A2/],
    ] as const) {
      const misplaced = { ...a, x, y }
      assert.throws(() => generate(api, misplaced, wide), msg)
      for (const mode of ['piece', 'parts', 'plates'] as const)
        assert.throws(
          () =>
            makeExport(mode, { ...blank('compact'), settings: wide, pieces: [misplaced] }, {}, misplaced.id),
          /geometry errors/,
        )
    }
  }
})

test('D2 installation addresses use its own origin and survive switching wall systems', () => {
  const p = panelExample()
  const original = p.settings
  const steel = mountingSettings(original, 0, 0)
  Object.assign(steel, { wallW: 410, wallH: 280 })
  p.settings = convertToFeet({ ...p, settings: steel }).settings
  assert.deepEqual(panelLayout(original), panelLayout(p.settings))
  const roundtrip = mountingSettings(readProject(structuredClone(p)).settings, 0, 0)
  assert.deepEqual([roundtrip.wallW, roundtrip.wallH], [410, 280])
  const d2 = panelLayout(original).find((v) => v.id === 'D2')!
  const a = piece('straight', 240, 280),
    b = { ...a, x: a.x + d2.x, y: a.y + d2.y }
  const aBase = generate(api, a, original).stations!,
    bBase = generate(api, b, original).stations!
  assert.ok(bBase.every((s) => s.base.panel === 'D2'))
  assert.deepEqual(
    aBase.map((s) => s.base.slots),
    bBase.map((s) => s.base.slots),
  )
})

test('all compact mounts share a base and clip, and export separately from functional parts', () => {
  const p = blank('compact')
  const common = new Map<string, Float32Array>()
  for (const kind of Object.keys(catalog) as Kind[]) {
    const track = piece(kind, 300, 300)
    p.pieces = [track]
    const g = generate(api, track, p.settings)
    for (const label of ['Universal grip clip', 'Twin-seat wall base']) {
      const part = g.parts!.find((v) => v.label === label)!
      const first = common.get(label)
      if (first) assert.deepEqual(part.printGeometry!.vertices, first)
      else common.set(label, part.printGeometry!.vertices)
    }
    const previous = generate(api, track, { ...p.settings, inlineFeet: 0 })
    assert.ok(sizeOf(g)[1] < sizeOf(previous)[1], kind)
    for (const mode of ['element', 'hardware'] as const) {
      const output = makeExport(mode, p, { [track.id]: g }, track.id)
      const plates = output.name.endsWith('.3mf')
        ? [output.bytes]
        : Object.values(unzipSync(output.bytes))
      const names = plates.flatMap((b) =>
        Array.from(
          strFromU8(unzipSync(b)['3D/3dmodel.model']).matchAll(/<object [^>]+name="([^"]+)"/g),
          (m) => m[1],
        ),
      )
      assert.deepEqual(
        names.sort(),
        g
          .parts!.filter((q) => Boolean(q.wallHardware) === (mode === 'hardware'))
          .map((q) => q.label)
          .sort(),
      )
    }
  }
})

test('old raised feet reopen and convert without changing a straight’s length or incline', () => {
  const old = feetExample()
  delete old.settings.inlineFeet
  const p = readProject(structuredClone(old))
  assert.equal(p.settings.inlineFeet, 0)
  assert.ok(
    generate(api, p.pieces[0], p.settings).parts!.some((q) => q.label === 'Two-hook wall base'),
  )
  const converted = convertToFeet(p)
  assert.deepEqual(converted.pieces, p.pieces)
  assert.equal(converted.settings.inlineFeet, 1)
  const workshop = feetExample(),
    models = modelsFor(workshop)
  const rows = workshop.pieces
    .slice(0, 2)
    .flatMap((a) => models[a.id].stations!.map((s) => s.base.slots[0][1]))
  assert.equal(new Set(rows).size, 1)
  const manifest = strFromU8(
    unzipSync(makeExport('parts', workshop, models, '').bytes)['parts-list.txt'],
  )
  assert.match(manifest, /left seat · foot X/)
  assert.match(manifest, /right seat · foot X/)
})

test('maze rows provide two clear passages and alternate across the chamber', () => {
  const p = blank('compact'),
    track = piece('pegmaze', 300, 300)
  for (const rows of [1, 3, 5]) {
    track.shape.rows = rows
    const g = generate(api, track, p.settings)
    const pegs = g.parts!.filter((q) => q.label?.startsWith('Removable peg'))
    assert.equal(pegs.length, 3 * rows)
    let previous: number | undefined
    for (let i = 0; i < rows; i++) {
      const group = pegs.slice(3 * i, 3 * i + 3)
      assert.ok(group.every((v) => Math.abs(v.min[0] - group[0].min[0]) < 0.001))
      assert.ok(
        group
          .slice(1)
          .every((v, j) => v.min[2] - group[j].max[2] >= p.settings.marble + p.settings.clearance),
      )
      const middle = (group[1].min[2] + group[1].max[2]) / 2 - track.shape.offset
      if (previous !== undefined) assert.ok(previous * middle < 0)
      previous = middle
    }
  }
})

test('four different elements transfer on a single horizontal slot row', async () => {
  const p = rowExample(),
    gs = modelsFor(p)
  assert.deepEqual(
    [...new Set(Object.values(gs).flatMap((g) => g.stations!.map((s) => s.base.slots[0][1])))],
    [300],
  )
  assert.deepEqual(
    intersecting(
      api,
      possibleOverlaps(p.pieces, gs),
      p.pieces.map((a) => ({ ...a, g: gs[a.id] })),
    ),
    [],
  )
  for (const [i, a] of p.pieces.slice(1).entries())
    assert.ok(aligned(p.pieces[i], gs[p.pieces[i].id], a, gs[a.id], false))
  const sim = await simulate(p, gs)
  try {
    let f = sim.step()
    while (f.status === 'Rolling' && f.time < 8) f = sim.step()
    assert.equal(f.trays[0], p.pieces.at(-1)!.id)
  } finally {
    sim.free()
  }
})
