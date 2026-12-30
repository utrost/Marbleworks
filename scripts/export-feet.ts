import { mkdirSync, writeFileSync } from 'node:fs'
import Module from 'manifold-3d'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { generate } from '../src/geometry'
import { makeExport } from '../src/export'
import { blank, feetExample, piece } from '../src/model'

const api = await Module()
api.setup()
const project = feetExample()
const models = Object.fromEntries(
  project.pieces.map((p) => [p.id, generate(api, p, project.settings)]),
)
const dir = 'public/feet'
mkdirSync(dir, { recursive: true })
const workshop = makeExport('plates', project, models, '')
writeFileSync(dir + '/workshop-plates.zip', workshop.bytes)
const kit = {
  ...project,
  name: '0-3-6 mm fit kit',
  pieces: project.pieces.slice(0, 2),
  links: project.links.slice(0, 1),
}
const first = kit.pieces[0]
const spare = generate(api, { ...first, y: first.y + 3 }, kit.settings).parts!.find((g) =>
  g.label?.startsWith('Foot 3 mm'),
)
if (!spare) throw Error('Missing 3 mm interchangeable foot')
const gs = {
  ...models,
  [first.id]: { ...models[first.id], parts: [...models[first.id].parts!, spare] },
}
const archive: Record<string, Uint8Array> = {}
for (const mode of ['parts', 'plates'] as const) {
  const bundle = unzipSync(makeExport(mode, kit, gs, '').bytes)
  for (const [name, bytes] of Object.entries(bundle)) {
    if (name === 'parts-list.txt') {
      if (mode === 'parts') archive[name] = bytes
    } else archive[mode + '/' + name] = bytes
  }
}
archive['Montage.txt'] = strToU8(
  [
    'Passprobe für zwei gleiche 200-mm-Schienen und 16-mm-Murmeln',
    'Drucke entweder die belegten Platten unter plates/ oder die einzelnen Teile unter parts/ in den Mengen der parts-list.txt.',
    'Haken beidseitig einhängen und absenken. Fuß auf die Aufnahme schieben. Beide Clips von den Enden auf die Griffkante schieben und die Achsen in die Füße einrasten.',
    'Den Keil in den linken Clip einschieben, bis er die Griffkante hält. Den rechten Clip für den Längenausgleich frei lassen.',
    'Erste Gerade: 6 mm links und 0 mm rechts, gleiche Lochreihe, 120 mm Auflagenabstand. Beide Füße vertauschen, um das Gefälle umzukehren.',
    'Den zusätzlichen 3-mm-Fuß gegen den 6-mm-Fuß tauschen für die flachere Passprobe. Für den Nahttest wieder 6 und 0 mm einsetzen.',
    'Zweite Gerade: 16 und 10 mm auf der tieferen, versetzten Lochreihe. Die genauen Schlitzkoordinaten beider Geraden stehen in parts-list.txt.',
    'Mit der Hand prüfen, ob die Füße sitzen und sich der feste Clip nicht längs verschiebt. Erst dann eine Murmel langsam über die Naht rollen lassen.',
    'Die Auffangschale gehört zur vollständigen Werkstattdatei. Dieses Passprobenpaket enthält die zwei Geraden und ihre Montageteile.',
  ].join('\n'),
)
writeFileSync(dir + '/fit-kit.zip', zipSync(archive, { level: 0 }))
console.log(Object.keys(archive).join('\n'))

const loadTests: Record<string, Uint8Array> = {}
for (const kind of ['funnel', 'lift'] as const) {
  const test = blank()
  if (kind === 'funnel') test.settings.bedMargin = 16
  const track = piece(kind, 300, 300)
  test.name = kind + ' mounting test'
  test.pieces = [track]
  const g = generate(api, track, test.settings)
  const bundle = unzipSync(makeExport('plates', test, { [track.id]: g }, track.id).bytes)
  for (const [name, data] of Object.entries(bundle)) loadTests[kind + '/' + name] = data
  loadTests[kind + '/project.json'] = strToU8(JSON.stringify(test, null, 2))
}
writeFileSync(dir + '/load-tests.zip', zipSync(loadTests, { level: 0 }))
