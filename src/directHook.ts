// V6 as printed in the fit trial. The profile lies on its broad print face.
// First coordinate is distance from the board, second is installed height.
import type { Vec2 } from 'manifold-3d'
import type { tooling } from './mechanics'

export type CadTools = ReturnType<typeof tooling>
export const pinWidth = 4.5
export const ledge = 3.8
export const slotDatum = 5 + Math.sqrt(2.5 ** 2 - (pinWidth / 2) ** 2)

export function directHook(
  c: CadTools,
  height: number,
  panel: number,
  clearance: number,
  travel = 0,
) {
  const section = (points: Vec2[]) => c.profile(points, pinWidth, 0)
  const seat = ledge + height
  const backLip = -(panel + clearance - 0.1)
  const frame = section([
    [backLip - 2.8, -5.3],
    [backLip - 0.75, -5.3],
    [backLip, -4.4],
    [backLip, 0],
    [1.5, 0],
    [2.4, -1.2],
    [4.1, -6.8],
    [16.4, seat - 3.3],
    [17.4, seat - 2.4],
    [17.4, seat],
    [12.5, seat],
    [12.5, seat + 5.7],
    [12.1, seat + 6.3],
    [10.95, seat + 6.3],
    [10.95, seat],
    [10.9, seat],
    [10.9, seat - 2.1],
    [9.6, seat - 3.1],
    [7.6, seat - 3.1],
    [7.6, seat],
    [4.1, seat],
    [1.6, 3.6],
    [backLip - 2.8, 3.6],
  ])
  const pad = section([
    [0.6, -10],
    [-0.65, -11.2],
    [-0.65, -12.1],
    [0.55, -13.5],
    [1.25, -13.1],
    [2.1, -8.7],
    [1.7, 1],
    [0.2, 1],
  ])
  const latch = section([
    [2.3, 2.6],
    [4, 3],
    [2.05, 11],
    [1.4, 18.7],
    [0.6, 19.3],
    [0, 19],
    [0, 17.4],
    [0.65, 11.1],
    [-0.9, 11.1],
    [-0.9, 10],
    [0.8, 8.7],
  ])
  const spring: Vec2[] = [
    [8.2, seat - 3.25],
    [9.91, seat - 3.25],
    [9.91, seat - 1],
    [9.76, seat + 6.1],
    [10.11, seat + 9.1],
    [9.56, seat + 9.7],
    [8.61, seat + 9.45],
    [7.41, seat + 7.7],
    [7.41, seat + 6.85],
    [8.36, seat + 6.85],
    [8.36, seat + 5.85],
    [8.1, seat + 4.65],
    [8.1, seat + 3.9],
    [8.36, seat + 2.45],
    [8.36, seat + 0.2],
  ]
  const pin = section(
    spring.map(([depth, z]) => {
      const t = Math.max(0, Math.min(1, (z - seat + 3.1) / 9.95))
      return [depth + (travel * t * t * (3 - t)) / 2, z]
    }),
  )
  const heel = section([
    [-0.4, -17.5],
    [0.4, -18.3],
    [2.65, -18.3],
    [13.9, seat - 2],
    [12, seat - 2.2],
    [4.1, -5.3],
    [3.3, -4.2],
    [3.25, -11.2],
    [2.7, -14.5],
    [-0.4, -14.8],
  ])
  return c.union(frame, pad, latch, pin, heel)
}
