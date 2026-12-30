import * as T from 'three'
import type { Geometry, V3 } from './model'
export function buffer(g: Geometry) {
  const b = new T.BufferGeometry()
  b.setAttribute('position', new T.BufferAttribute(g.vertices, 3))
  b.setIndex(new T.BufferAttribute(g.indices, 1))
  b.computeVertexNormals()
  return b
}
export function cameraAt(
  center: V3,
  width: number,
  height: number,
  aspect: number,
  yaw: number,
  pitch: number,
  zoom: number,
) {
  const distance = Math.max(5000, Math.hypot(width, height) * 1.5)
  const span = Math.max(height, width / aspect) / zoom,
    cam = new T.OrthographicCamera(
      (-span * aspect) / 2,
      (span * aspect) / 2,
      span / 2,
      -span / 2,
      0.1,
      distance * 3,
    )
  const c = new T.Vector3(...center)
  cam.position
    .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    .multiplyScalar(distance)
    .add(c)
  cam.lookAt(c)
  cam.updateMatrixWorld()
  return cam
}
export function screen(cam: T.Camera, v: V3, w: number, h: number): V3 {
  const a = new T.Vector3(...v).project(cam)
  return [((a.x + 1) * w) / 2, ((1 - a.y) * h) / 2, a.z]
}
// Software projection also supplies library thumbnails and works on machines without WebGL.
export function paint(
  ctx: CanvasRenderingContext2D,
  items: { g: Geometry; at: V3; color: string }[],
  cam: T.Camera,
  w: number,
  h: number,
) {
  const faces: { z: number; color: string; v: number[] }[] = [],
    pa = new T.Vector3(),
    pb = new T.Vector3(),
    pc = new T.Vector3(),
    light = new T.Vector3(-0.48, 0.9, 0.23).normalize()
  for (const { g, at, color } of items) {
    const points: number[][] = [],
      c = new T.Color(color)
    for (let i = 0; i < g.vertices.length; i += 3)
      points.push(
        screen(
          cam,
          [g.vertices[i] + at[0], g.vertices[i + 1] + at[1], g.vertices[i + 2] + at[2]],
          w,
          h,
        ),
      )
    for (let i = 0; i < g.indices.length; i += 3) {
      const a = g.indices[i],
        b = g.indices[i + 1],
        d = g.indices[i + 2],
        x = points[a],
        y = points[b],
        z = points[d]
      if ((y[0] - x[0]) * (z[1] - x[1]) - (y[1] - x[1]) * (z[0] - x[0]) >= 0) continue
      pa.fromArray(g.vertices, a * 3)
      pb.fromArray(g.vertices, b * 3).sub(pa)
      pc.fromArray(g.vertices, d * 3).sub(pa)
      const lum = 0.47 + 0.84 * Math.max(-0.24, pb.cross(pc).normalize().dot(light))
      faces.push({
        z: x[2] + y[2] + z[2],
        color: '#' + c.clone().multiplyScalar(lum).getHexString(),
        v: [x[0], x[1], y[0], y[1], z[0], z[1]],
      })
    }
  }
  faces.sort((a, b) => b.z - a.z)
  ctx.lineWidth = 0.55
  for (const f of faces) {
    ctx.fillStyle = ctx.strokeStyle = f.color
    ctx.beginPath()
    ctx.moveTo(f.v[0], f.v[1])
    ctx.lineTo(f.v[2], f.v[3])
    ctx.lineTo(f.v[4], f.v[5])
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
}
