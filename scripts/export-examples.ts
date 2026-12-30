import { writeFileSync } from 'node:fs'
import Module from 'manifold-3d'
import { generate } from '../src/geometry'
import { makeExport } from '../src/export'
import { pegRaceExample, stuntExample, valleyExample, rowExample, type Project } from '../src/model'

const api = await Module()
api.setup()
function writeExample(folder: string, project: Project, ids: string[], wholeRun = true) {
  const models = Object.fromEntries(
    project.pieces.map((p) => [p.id, generate(api, p, project.settings)]),
  )
  const files = project.pieces
    .filter((p) => ids.includes(p.kind))
    .map((p) => makeExport('piece', project, models, p.id))
  if (wholeRun) files.push(makeExport('plates', project, models, ''))
  for (const { name, bytes } of files) writeFileSync('public/' + folder + '/' + name, bytes)
}
writeExample('grandprix', pegRaceExample(), ['gridgate', 'pegmaze', 'finishflag'])
writeExample('valley', valleyExample(), ['valley', 'laneshift', 'tunnel'], false)
writeExample('stunts', stuntExample(), ['loop', 'wheel', 'letters'])

writeExample('feet', rowExample(), [])
