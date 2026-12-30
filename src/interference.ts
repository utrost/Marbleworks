import type { ManifoldToplevel, Manifold } from 'manifold-3d'
import type { Geometry, Models, Piece } from './model'

export type Pair = [string, string]
export function possibleOverlaps(pieces: Piece[], models: Models): Pair[] {
  const boxes = pieces
    .flatMap((p) => {
      const g = models[p.id]
      return g ? [{ id: p.id, x: p.x, y: p.y, g }] : []
    })
    .sort((a, b) => a.x + a.g.min[0] - b.x - b.g.min[0])
  const pairs: Pair[] = []
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i]
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j]
      if (b.x + b.g.min[0] >= a.x + a.g.max[0] - 0.02) break
      if (
        Math.min(a.y + a.g.max[1], b.y + b.g.max[1]) -
          Math.max(a.y + a.g.min[1], b.y + b.g.min[1]) >
        0.02
      )
        pairs.push([a.id, b.id])
    }
  }
  return pairs
}

export function intersecting(
  api: ManifoldToplevel,
  pairs: Pair[],
  items: { id: string; x: number; y: number; g: Geometry }[],
) {
  const solids = new Map<string, Manifold>()
  try {
    for (const { id, x, y, g } of items) {
      const local = new api.Manifold(
        new api.Mesh({ numProp: 3, vertProperties: g.vertices, triVerts: g.indices }),
      )
      try {
        solids.set(id, local.translate([x, y, 0]))
      } finally {
        local.delete()
      }
    }
    return pairs.filter(([a, b]) => {
      const overlap = solids.get(a)!.intersect(solids.get(b)!)
      try {
        return overlap.volume() > 0.5
      } finally {
        overlap.delete()
      }
    })
  } finally {
    for (const solid of solids.values()) solid.delete()
  }
}
