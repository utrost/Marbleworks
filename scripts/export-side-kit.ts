import { writeFileSync } from 'node:fs'
import Module from 'manifold-3d'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { generate } from '../src/geometry'
import { makeExport } from '../src/export'
import { sideGripExample } from '../src/model'

const api = await Module()
api.setup()
const project = sideGripExample()
const rail = project.pieces[0]
project.pieces = [rail]
project.links = []
const models = { [rail.id]: generate(api, rail, project.settings) }
const archive = unzipSync(makeExport('plates', project, models, rail.id).bytes)
const designs = unzipSync(makeExport('parts', project, models, rail.id).bytes)
for (const [name, bytes] of Object.entries(designs)) archive['individual/' + name] = bytes
archive['fit-trial.txt'] = strToU8(
  [
    'Wall-side grip fit trial — 80 mm straight, 16 mm marble, 28 mm channel center from the board',
    'Print the packed plate once, or print individual designs in the quantities listed. Preview the rear buttons and wall hooks in your slicer and enable removable supports where needed. Clear both fork notches and keeper guides.',
    'Seat the low-profile base in its two indicated SKÅDIS slots. Slide each marked foot down onto its listed seat. Lower the two button necks into the forks with their heads behind the cheeks. The lower pads should steady the track against forward tipping.',
    'Push both keepers down from above until their detents engage. Test gentle forward and upward pressure by hand. Pull the keepers upward and lift the rail vertically free without sliding it off either end.',
    'Swap the high and low feet on the base, reinstall the same rail and keepers, and roll a marble in the opposite direction. Check both retention and repeated release before printing a full run.',
  ].join('\n'),
)
archive['project.json'] = strToU8(JSON.stringify(project, null, 2))
writeFileSync('public/feet/wall-side-fit-kit.zip', zipSync(archive, { level: 0 }))
