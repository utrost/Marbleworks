import { readFileSync, writeFileSync } from 'node:fs'
import { catalog, hookHeightField, offsetField, piece, type Field, type Kind } from '../src/model'

import { hookLayout } from '../src/hookHeights'

const notes: Record<Kind, string> = {
  start:
    'A wide loading cup narrows to a single outlet. Put it at the high end of a run for a repeatable release point.',
  catch:
    'A widening tray with an end stop receives the marble. Connect it after the last track to record a successful catch.',
  straight:
    'Use two V6 hooks of different heights to set the slope. Reversing the incline swaps the support heights and reuses the same rail print.',
  drop: 'A steep chute spends height over a short horizontal distance. Use a receiving track below the outlet for a deliberate drop.',
  turn: 'A half turn sends the marble back along the wall in the other direction. Its radius determines the depth needed in front of the board.',
  valley:
    'The marble accelerates into a dip and must climb back out. Increase the feeder height or reduce valley depth if it stalls.',
  laneshift:
    'A smooth bend changes the distance from the wall. Use it to lead into a deeper track and align the downstream inlet in 3D.',
  tunnel:
    'Open-sided arches cover the running channel. Extra headroom sets how much space the marble has beneath them.',
  bridge:
    'The track swings outward from the board to cross in front of another lane. Inspect the clear span and depth against the passing track in the 3D view.',
  loop: 'A descending feeder supplies speed for a vertical loop. The exit crosses the entry at a different depth. Feeder drop and loop radius affect whether the marble clears the crown.',
  stairs:
    'A series of downward steps breaks a descent into short drops. The riser height and tread length set the total fall and run.',
  zigzag:
    'Alternating bends move the marble towards and away from the board. Bend depth and count control the changes of direction.',
  wave: 'A track with repeated rises and dips superimposed on an overall fall. Tall waves can stop a slow marble.',
  funnel:
    'A sloping bowl feeds a central outlet. Leave a receiving lane beneath it and check the outlet against your marble diameter.',
  spiral:
    'A helical channel loses height on each turn. The pitch must leave sufficient clearance beneath the turn above.',
  race: 'A wide, banked bowl accepts two marbles side by side and narrows toward its outlet. Adjust its width and entry spacing to give the marbles room to pass.',
  gridgate:
    'Two fingers stage marbles in adjacent lanes. Lift the shared gate on the printed assembly to release them together.',
  pegmaze:
    'Three removable pegs per row and alternating guide fences split the sloping chamber into branching paths. Change the peg pattern after printing, or adjust row count and spacing before export.',
  finishflag:
    'The first marble to hit the central trigger swings the flag and latches the winning side. Lift the pin and recenter the pointer to run another race.',
  turnout:
    'A pivoting paddle guides successive marbles into alternate branches. Align outlet A and outlet B with separate receiving tracks.',
  bucket:
    'A counterweighted bucket holds a marble until the load tips it. The pivot location and counterweight offset affect how many marbles it releases together.',
  lift: 'A hand crank turns an auger that carries marbles up to an elevated discharge. The sleeve, screw, bearing cap and crank print as separate components.',
  wheel:
    'A marble enters a pocket and turns the rotor under its weight. The cover and retaining clip hold the axle in the frame.',
  letters:
    'A passing marble trips a hinged letter tile. Choose A–Z before export and reset the tile by hand after a run.',
}
const groups: [string, Kind[]][] = [
  ['Loading and catching', ['start', 'catch']],
  [
    'Tracks and crossings',
    [
      'straight',
      'drop',
      'turn',
      'valley',
      'laneshift',
      'tunnel',
      'bridge',
      'loop',
      'stairs',
      'zigzag',
      'wave',
    ],
  ],
  ['Bowls and spirals', ['funnel', 'spiral', 'race']],
  ['Race equipment', ['gridgate', 'pegmaze', 'finishflag']],
  ['Moving mechanisms', ['turnout', 'bucket', 'lift', 'wheel', 'letters']],
]
const kinds = groups.flatMap(([, items]) => items)
if (new Set(kinds).size !== kinds.length || kinds.length !== Object.keys(catalog).length)
  throw Error('Every library element must appear once in the directory.')

const lines = [
  '# Element directory',
  '',
  'All 24 elements are shown at their default dimensions with V6 rear sockets. The separate direct hooks are hidden in the library. Each image is a screenshot of the designer’s library preview. Measurements are in millimeters unless another unit is shown. A field’s range is an input limit. Combinations still have to pass the geometry and printer checks.',
  '',
  '[Designer guide](../../README.md) · [Specification](../SPECIFICATION.md)',
  '',
  ...groups.map(
    ([name, items]) =>
      '**' +
      name +
      '** · ' +
      items
        .map(
          (k) =>
            '[' +
            catalog[k].name +
            '](#' +
            catalog[k].name.toLowerCase().replaceAll(' ', '-') +
            ')',
        )
        .join(' · ') +
      '\n',
  ),
]
function row(f: Field, initial: number, label = f.label) {
  const suffix = f.unit ? ' ' + f.unit : ''
  if (f.key === 'letter') return '| Letter | ' + String.fromCharCode(65 + initial) + ' | A–Z |'
  return '| ' + label + ' | ' + initial + suffix + ' | ' + f.min + '–' + f.max + suffix + ' |'
}
for (const [group, items] of groups) {
  lines.push('## ' + group, '')
  for (const kind of items) {
    const definition = catalog[kind],
      element = piece(kind),
      defaults = element.shape
    lines.push(
      '### ' + definition.name,
      '',
      '![' + definition.name + ' track and functional components](images/' + kind + '.png)',
      '',
      notes[kind],
      '',
      '| Control | Default | Range |',
      '| --- | ---: | ---: |',
    )
    for (const f of definition.fields) {
      if (kind === 'straight' && f.key === 'fall') continue
      lines.push(row(f, defaults[f.key]))
    }
    if (kind === 'straight') {
      const { inlet, outlet } = hookLayout(element)
      lines.push(
        row(hookHeightField, inlet, 'Inlet hook height'),
        row(hookHeightField, outlet, 'Outlet hook height'),
      )
    } else lines.push(row(hookHeightField, 0, 'Both hook heights'))
    lines.push(row(offsetField, defaults.offset), '')
  }
}
const path = 'docs/elements/README.md',
  text = lines.join('\n')
if (process.argv.includes('--check')) {
  if (readFileSync(path, 'utf8') !== text)
    throw Error('Refresh the directory with npm run docs:catalog.')
} else writeFileSync(path, text)
