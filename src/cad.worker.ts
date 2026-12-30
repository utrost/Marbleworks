import Module from 'manifold-3d'
import wasm from 'manifold-3d/manifold.wasm?url'
import { generate } from './geometry'
import type { Piece, Numbers, Geometry } from './model'
import { intersecting, type Pair } from './interference'
const ready = Module({ locateFile: () => wasm }).then((api) => {
  api.setup()
  return api
})
self.onmessage = async ({
  data,
}: {
  data:
    | { key: string; piece: Piece; settings: Numbers }
    | {
        sequence: number
        pairs: Pair[]
        items: { id: string; x: number; y: number; g: Geometry }[]
      }
}) => {
  if ('pairs' in data) {
    try {
      self.postMessage({
        sequence: data.sequence,
        clashes: intersecting(await ready, data.pairs, data.items),
      })
    } catch {
      self.postMessage({
        sequence: data.sequence,
        checkError: 'Could not check the layout for overlapping solids.',
      })
    }
    return
  }
  try {
    const model = generate(await ready, data.piece, data.settings)
    self.postMessage(
      { key: data.key, model },
      { transfer: [model.vertices.buffer, model.indices.buffer] },
    )
  } catch (e) {
    self.postMessage({ key: data.key, error: e instanceof Error ? e.message : String(e) })
  }
}
