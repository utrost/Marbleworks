import { panelLayout } from './panels'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import * as T from 'three'
import { Box, Scan, Magnet, Plus, Minus, Maximize, Move, Rotate3D } from 'lucide-react'
import {
  catalog,
  boardSlots,
  world,
  settingsFor,
  type Project,
  type Models,
  type Kind,
  type Geometry,
  type V3,
  type Piece,
} from './model'
import { buffer, cameraAt, paint, screen } from './render'

function colorFor(kind: Kind, part: Geometry) {
  if (part.label === 'Top-release keeper') return '#578aca'
  if (part.wallHardware) return '#718079'
  if (part.motion || (kind === 'pegmaze' && part.label?.startsWith('Removable peg')))
    return '#da813b'
  return catalog[kind].color
}
export function Thumbnail({
  g,
  kind,
  rear,
}: {
  g?: Geometry
  kind: Kind
  rear?: 'seated' | 'lifted'
}) {
  const direct = g?.parts?.some((part) => part.label?.startsWith('V6 direct hook'))
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current,
      ctx = c?.getContext('2d')
    if (!g || !c || !ctx) return
    const items = (g.parts ?? [g])
      .filter((part) => rear || !part.wallHardware)
      .map((part) => {
        const cap = part.label === 'Top-release keeper'
        const base = part.label === 'Low-profile twin-seat base'
        const at: V3 = [0, 0, 0]
        if (rear === 'lifted') {
          if (cap) at[1] = 47
          else if (base) at[2] = -12
          else if (!part.wallHardware) {
            at[1] = 12
            at[2] = direct ? 0 : 16
          }
        }
        return { g: part, at, color: rear && base ? '#99a397' : colorFor(kind, part) }
      })
    const w = c.width,
      h = c.height
    const mid = [0, 1, 2].map(
      (i) =>
        (Math.min(...items.map((p) => p.g.min[i] + p.at[i])) +
          Math.max(...items.map((p) => p.g.max[i] + p.at[i]))) /
        2,
    ) as V3
    const cam = cameraAt(
      mid,
      1,
      1,
      w / h,
      rear ? 2.19 : -0.46,
      !rear && kind === 'pegmaze' ? 1.04 : 0.46,
      1,
    )
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity
    for (const { g: part, at } of items)
      for (let i = 0; i < part.vertices.length; i += 3) {
        const [x, y] = screen(
          cam,
          [part.vertices[i] + at[0], part.vertices[i + 1] + at[1], part.vertices[i + 2] + at[2]],
          w,
          h,
        )
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
    const k = Math.min((w - 26) / (maxX - minX), (h - 14) / (maxY - minY))
    cam.zoom = k
    cam.updateProjectionMatrix()
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.translate(((w - minX - maxX) * k) / 2, ((h - minY - maxY) * k) / 2)
    paint(ctx, items, cam, w, h)
    ctx.restore()
  }, [g, kind, rear, direct])
  return rear ? (
    <canvas
      ref={ref}
      width={480}
      height={260}
      className="rear-grip"
      role="img"
      aria-label={
        direct
          ? rear === 'lifted'
            ? 'Rear sockets lifted off V6 hooks'
            : 'Rear sockets seated on V6 hooks'
          : 'Wall-facing side with ' +
            (rear === 'lifted' ? 'element and keepers lifted' : 'buttons seated in forks')
      }
    />
  ) : (
    <canvas ref={ref} width={176} height={85} className="thumb" aria-hidden="true" />
  )
}
interface Props {
  project: Project
  models: Models
  selected: string
  select: (id: string) => void
  move: (id: string, x: number, y: number, final: boolean) => void
  ball: V3 | null
  following: V3[]
  angles: Record<string, number>
  ballRadius: number
  bad: Set<string>
  locked: boolean
}
export function Viewport({
  project: savedProject,
  models,
  selected,
  select,
  move,
  ball,
  following,
  angles,
  ballRadius,
  bad,
  locked,
}: Props) {
  const [preview, setPreview] = useState<{ id: string; x: number; y: number } | null>(null)
  const project = useMemo(
    () =>
      preview
        ? {
            ...savedProject,
            pieces: savedProject.pieces.map((a) =>
              a.id === preview.id ? { ...a, x: preview.x, y: preview.y } : a,
            ),
          }
        : savedProject,
    [savedProject, preview],
  )
  const host = useRef<HTMLDivElement>(null),
    soft = useRef<HTMLCanvasElement>(null),
    ctx3 = useRef<T.WebGLRenderer | null>(null)
  const [size, setSize] = useState([800, 600]),
    [mode, setMode] = useState<'wall' | 'orbit'>(
      savedProject.name === 'Single-row run' ? 'wall' : 'orbit',
    ),
    [angle, setAngle] = useState([-0.24, 0.46]),
    [zoom, setZoom] = useState(savedProject.name === 'Switchyard race' ? 1.5 : 1),
    [pan, setPan] = useState([0, savedProject.name === 'Switchyard race' ? 40 : 0])
  const [renderMode, setRenderMode] = useState(''),
    [labels, setLabels] = useState(true),
    [hardware, setHardware] = useState(true)
  const visible = (g: Geometry) => (g.parts ?? [g]).filter((part) => hardware || !part.wallHardware)
  const drag = useRef<{
    id: string
    start: number[]
    xy: number[]
    moved: boolean
    action: string
    latest: number[]
  } | null>(null)
  const { wallW, wallH } = project.settings
  const panels = useMemo(() => panelLayout(project.settings), [project.settings])
  const maxZoom = panels.length > 1 ? 12 : 3
  const previousSize = useRef([wallW, wallH])
  useEffect(() => {
    if (previousSize.current[0] !== wallW || previousSize.current[1] !== wallH) {
      setZoom(1)
      setPan([0, 0])
      previousSize.current = [wallW, wallH]
    }
  }, [wallW, wallH])
  const cam = cameraAt(
    [wallW / 2 + pan[0], wallH / 2 + pan[1], 15],
    wallW * 1.14,
    wallH * 1.25,
    size[0] / size[1],
    mode === 'wall' ? 0 : angle[0],
    mode === 'wall' ? 0 : angle[1],
    zoom,
  )
  const live = useRef<{
    scene: T.Scene
    marble: T.Mesh
    others: T.Mesh[]
    moving: { id: string; mesh: T.Mesh; motion: NonNullable<Geometry['motion']> }[]
  } | null>(null)
  const backdrop = useRef<HTMLCanvasElement | null>(null)
  const selectedPiece = project.pieces.find((a) => a.id === selected),
    sg = models[selected]
  const start =
      project.pieces.find((a) => a.kind === 'start') ??
      project.pieces.find((a) => a.kind === 'turnout') ??
      project.pieces.find((a) => ['bucket', 'race', 'lift'].includes(a.kind)),
    spawn = start && models[start.id] ? world(start, models[start.id].spawn) : null
  const r = ball ? ballRadius : start ? settingsFor(start, project.settings).marble / 2 : 8
  const ballPos: V3 | null = ball ?? (spawn ? [spawn[0], spawn[1] + r + 0.5, spawn[2]] : null)
  useEffect(() => {
    const node = host.current!
    const ro = new ResizeObserver(([e]) =>
      setSize([Math.max(1, e.contentRect.width), Math.max(1, e.contentRect.height)]),
    )
    ro.observe(node)
    try {
      const gl = new T.WebGLRenderer({ antialias: true, alpha: true })
      gl.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      gl.shadowMap.enabled = true
      gl.shadowMap.type = T.PCFSoftShadowMap
      gl.setClearColor(0, 0)
      node.prepend(gl.domElement)
      ctx3.current = gl
      setRenderMode('webgl')
    } catch {
      setRenderMode('canvas')
    }
    return () => {
      ro.disconnect()
      ctx3.current?.dispose()
      ctx3.current?.domElement.remove()
      ctx3.current = null
    }
  }, [])
  useEffect(() => {
    const gl = ctx3.current
    if (!gl) return
    const scene = new T.Scene()
    for (const panel of panels) {
      const wall = new T.Mesh(
        new T.BoxGeometry(panel.width, panel.height, 2),
        new T.MeshStandardMaterial({ color: '#e4e6e2', roughness: 1 }),
      )
      wall.position.set(panel.x + panel.width / 2, panel.y + panel.height / 2, -1.2)
      wall.receiveShadow = true
      if (panels.length > 1)
        wall.add(
          new T.LineSegments(
            new T.EdgesGeometry(wall.geometry),
            new T.LineBasicMaterial({ color: '#919d92' }),
          ),
        )
      scene.add(wall)
    }
    if (project.settings.skadis) {
      const path = new T.Shape()
      path.moveTo(-2.5, -5)
      path.absarc(0, -5, 2.5, Math.PI, 2 * Math.PI, false)
      path.lineTo(2.5, 5)
      path.absarc(0, 5, 2.5, 0, Math.PI, false)
      path.closePath()
      const slots = boardSlots(project.settings),
        marks = new T.InstancedMesh(
          new T.ShapeGeometry(path),
          new T.MeshBasicMaterial({ color: '#89938a' }),
          slots.length,
        )
      slots.forEach(([x, y], i) =>
        marks.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, 0.06)),
      )
      scene.add(marks)
    } else {
      const dots: number[] = []
      for (let x = 10; x < wallW; x += 10)
        for (let y = 10; y < wallH; y += 10) dots.push(x, y, 0.02)
      const grid = new T.BufferGeometry()
      grid.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
      scene.add(
        new T.Points(
          grid,
          new T.PointsMaterial({ color: '#9baca6', size: 1.55, sizeAttenuation: false }),
        ),
      )
    }
    scene.add(new T.AmbientLight(0xffffff, 1.9))
    const key = new T.DirectionalLight('#fff8eb', 2.45)
    key.position.set(-wallW * 0.4, wallH * 1.5, wallW)
    key.target.position.set(wallW / 2, wallH / 2, 0)
    key.castShadow = true
    Object.assign(key.shadow.camera, {
      left: -wallW,
      right: wallW,
      top: wallH,
      bottom: -wallH,
      far: wallW * 5,
    })
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.12
    scene.add(key, key.target)
    const moving: NonNullable<typeof live.current>['moving'] = []
    for (const a of project.pieces)
      for (const g of models[a.id] ? visible(models[a.id]) : []) {
        const mesh = new T.Mesh(
          buffer(g),
          new T.MeshStandardMaterial({
            color: bad.has(a.id) ? '#d77970' : colorFor(a.kind, g),
            flatShading: true,
            roughness: 0.65,
          }),
        )
        mesh.position.set(a.x, a.y, 0)
        if (g.motion) {
          const pivot = new T.Vector3(...g.motion.pivot)
          mesh.geometry.translate(-pivot.x, -pivot.y, -pivot.z)
          mesh.position.add(pivot)
          moving.push({ id: a.id + (g.motion.lockPin ? '.pin' : ''), mesh, motion: g.motion })
        }
        mesh.castShadow = mesh.receiveShadow = true
        scene.add(mesh)
        const edges = new T.LineSegments(
          new T.EdgesGeometry(mesh.geometry, 34),
          new T.LineBasicMaterial({
            color: a.id === selected ? '#805622' : '#393b39',
            transparent: true,
            opacity: a.id === selected ? 0.47 : 0.19,
          }),
        )
        mesh.add(edges)
      }
    const marble = new T.Mesh(
      new T.SphereGeometry(1, 32, 20),
      new T.MeshPhongMaterial({ color: '#de9a35', specular: '#ffffff', shininess: 85 }),
    )
    marble.castShadow = true
    scene.add(marble)
    const others = Array.from({ length: project.settings.releaseCount - 1 }, (_, i) => {
      const mesh = new T.Mesh(
        new T.SphereGeometry(1, 32, 20),
        new T.MeshPhongMaterial({
          color: ['#397dc0', '#86aa6c', '#bc799f', '#a59cc6', '#66a9a0'][i],
          shininess: 85,
        }),
      )
      scene.add(mesh)
      return mesh
    })
    live.current = { scene, marble, others, moving }
    return () => {
      live.current = null
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments || o instanceof T.Points) {
          o.geometry.dispose()
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose()
        }
      })
      key.shadow.dispose()
    }
  }, [project, models, selected, bad, hardware, renderMode, wallW, wallH])
  useEffect(() => {
    if (ctx3.current) return
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d')
    if (!ctx) return
    const [w, h] = size
    canvas.width = w
    canvas.height = h
    const to = (p: V3) => screen(cam, p, w, h)
    const faces = new Path2D()
    for (const p of panels) {
      const path = new Path2D()
      const corners: V3[] = [
        [p.x, p.y, 0],
        [p.x + p.width, p.y, 0],
        [p.x + p.width, p.y + p.height, 0],
        [p.x, p.y + p.height, 0],
      ]
      corners.forEach((v, i) => {
        const [x, y] = to(v)
        if (i) path.lineTo(x, y)
        else path.moveTo(x, y)
      })
      path.closePath()
      ctx.fillStyle = '#e2e5df'
      ctx.strokeStyle = '#919d92'
      ctx.fill(path)
      ctx.stroke(path)
      faces.addPath(path)
    }
    ctx.fillStyle = '#b8c0b9'
    if (project.settings.skadis) {
      ctx.strokeStyle = '#9ca69e'
      ctx.lineCap = 'round'
      ctx.lineWidth = (5 * h) / (cam.top - cam.bottom)
      for (const [x, y] of boardSlots(project.settings)) {
        const a = to([x, y - 5, 0]),
          b = to([x, y + 5, 0])
        ctx.beginPath()
        ctx.moveTo(a[0], a[1])
        ctx.lineTo(b[0], b[1])
        ctx.stroke()
      }
    } else
      for (let x = 10; x < wallW; x += 10)
        for (let y = 10; y < wallH; y += 10) {
          const p = to([x, y, 0])
          ctx.fillRect(p[0], p[1], 1.2, 1.2)
        }
    ctx.save()
    ctx.clip(faces)
    ctx.fillStyle = 'rgba(62,71,57,.19)'
    ctx.filter = 'blur(3px)'
    for (const a of project.pieces) {
      if (!models[a.id]) continue
      for (const g of visible(models[a.id])) {
        const pts: V3[] = [],
          shadow = new Path2D()
        for (let i = 0; i < g.vertices.length; i += 3) {
          const z = g.vertices[i + 2]
          pts.push(to([a.x + g.vertices[i] + z * 0.23, a.y + g.vertices[i + 1] - z * 0.29, 0.1]))
        }
        for (let i = 0; i < g.indices.length; i += 3) {
          const x = pts[g.indices[i]],
            y = pts[g.indices[i + 1]],
            z = pts[g.indices[i + 2]]
          if ((y[0] - x[0]) * (z[1] - x[1]) - (y[1] - x[1]) * (z[0] - x[0]) >= 0) continue
          shadow.moveTo(x[0], x[1])
          shadow.lineTo(y[0], y[1])
          shadow.lineTo(z[0], z[1])
          shadow.closePath()
        }
        ctx.fill(shadow)
      }
    }
    ctx.restore()
    paint(
      ctx,
      project.pieces.flatMap((a) =>
        models[a.id] && !models[a.id].parts?.some((q) => q.motion)
          ? visible(models[a.id]).map((g) => ({
              g,
              at: [a.x, a.y, 0] as V3,
              color: bad.has(a.id) ? '#d77970' : colorFor(a.kind, g),
            }))
          : [],
      ),
      cam,
      w,
      h,
    )
    backdrop.current = canvas
  }, [project, models, bad, hardware, mode, angle, zoom, pan, size, renderMode])
  useEffect(() => {
    const gl = ctx3.current,
      sc = live.current
    if (gl && sc) {
      gl.setSize(size[0], size[1], false)
      for (const item of sc.moving) {
        const displacement = angles[item.id] ?? item.motion.initial
        if (item.motion.slide) {
          const pieceId = item.motion.lockPin ? item.id.slice(0, -4) : item.id
          const part = project.pieces.find((p) => p.id === pieceId)!
          item.mesh.position
            .set(part.x, part.y, 0)
            .add(new T.Vector3(...item.motion.pivot))
            .addScaledVector(new T.Vector3(...item.motion.axis), displacement)
        } else
          item.mesh.setRotationFromAxisAngle(
            new T.Vector3(...item.motion.axis),
            angles[item.id] ?? item.motion.initial,
          )
      }
      sc.others.forEach((m, i) => {
        m.visible = !!following[i]
        if (following[i]) {
          m.position.set(...following[i])
          m.scale.setScalar(r)
        }
      })
      sc.marble.visible = !!ballPos
      if (ballPos) {
        sc.marble.position.set(...ballPos)
        sc.marble.scale.setScalar(r)
      }
      gl.render(sc.scene, cam)
      return
    }
    const canvas = soft.current,
      ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !backdrop.current) return
    const [w, h] = size
    canvas.width = w
    canvas.height = h
    ctx.drawImage(backdrop.current, 0, 0)
    for (const a of project.pieces) {
      const parts = models[a.id]?.parts
      if (!parts?.some((g) => g.motion)) continue
      paint(
        ctx,
        visible(models[a.id]).map((g) => {
          const m = g.motion,
            at: V3 = [a.x, a.y, 0]
          if (!m) return { g, at, color: bad.has(a.id) ? '#d77970' : colorFor(a.kind, g) }
          if (m.slide) {
            const distance = angles[a.id + (m.lockPin ? '.pin' : '')] ?? 0
            return { g, at: at.map((v, i) => v + m.axis[i] * distance) as V3, color: '#d97536' }
          }
          const matrix = new T.Matrix4().makeRotationAxis(
              new T.Vector3(...m.axis),
              angles[a.id] ?? m.initial,
            ),
            pivot = new T.Vector3(...m.pivot),
            v = new T.Vector3(),
            vertices = g.vertices.slice()
          for (let i = 0; i < vertices.length; i += 3)
            v.fromArray(vertices, i).sub(pivot).applyMatrix4(matrix).add(pivot).toArray(vertices, i)
          return { g: { ...g, vertices }, at, color: '#d97536' }
        }),
        cam,
        w,
        h,
      )
    }
    const to = (p: V3) => screen(cam, p, w, h)
    for (const [i, position] of [ballPos, ...following].entries())
      if (position) {
        const [x, y] = to(position),
          rr = (r * h) / (cam.top - cam.bottom),
          gr = ctx.createRadialGradient(x - rr * 0.3, y - rr * 0.45, 0, x, y, rr)
        gr.addColorStop(0, '#edf5f5')
        gr.addColorStop(0.33, i ? '#69a3d3' : '#ecac49')
        gr.addColorStop(1, i ? '#25527c' : '#8c531e')
        ctx.fillStyle = gr
        ctx.beginPath()
        ctx.arc(x, y, rr, 0, Math.PI * 2)
        ctx.fill()
      }
  })
  const mouse = (e: PointerEvent) => {
    const rect = host.current!.getBoundingClientRect()
    return [e.clientX - rect.left, e.clientY - rect.top]
  }
  function hit(x: number, y: number) {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2((x / size[0]) * 2 - 1, 1 - (y / size[1]) * 2), cam)
    let id = '',
      nearest = Infinity
    for (const a of project.pieces) {
      const assembly = models[a.id]
      if (!assembly) {
        const [px, py] = screen(cam, [a.x, a.y, a.shape.offset], size[0], size[1])
        if (bad.has(a.id) && Math.hypot(x - px, y - py) < 38) return a.id
        continue
      }
      for (const g of visible(assembly)) {
        const v = new T.Vector3(),
          aa = new T.Vector3(),
          bb = new T.Vector3(),
          cc = new T.Vector3()
        for (let i = 0; i < g.indices.length; i += 3) {
          const pt = (dst: T.Vector3, j: number) =>
            dst.fromArray(g.vertices, g.indices[i + j] * 3).add(new T.Vector3(a.x, a.y, 0))
          if (ray.ray.intersectTriangle(pt(aa, 0), pt(bb, 1), pt(cc, 2), false, v)) {
            const d = v.distanceTo(ray.ray.origin)
            if (d < nearest) {
              nearest = d
              id = a.id
            }
          }
        }
      }
    }
    return id
  }
  function down(e: PointerEvent) {
    if (locked || e.button > 1) return
    const xy = mouse(e),
      id = e.button === 1 ? '' : hit(xy[0], xy[1]),
      p = project.pieces.find((a) => a.id === id)
    if (id) select(id)
    drag.current = {
      id,
      start: xy,
      xy: p ? [p.x, p.y] : mode === 'orbit' && e.button === 0 ? angle : pan,
      moved: false,
      action: p ? 'move' : mode === 'orbit' && e.button === 0 ? 'rotate' : 'pan',
      latest: xy,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function motion(e: PointerEvent) {
    const d = drag.current
    if (!d) return
    const xy = mouse(e),
      dx = xy[0] - d.start[0],
      dy = xy[1] - d.start[1]
    if (Math.abs(dx) + Math.abs(dy) < 3 && !d.moved) return
    d.moved = true
    const u = (cam.top - cam.bottom) / size[1]
    if (d.action === 'rotate')
      setAngle([
        Math.max(-1.25, Math.min(1.25, d.xy[0] + dx * 0.007)),
        Math.max(-0.55, Math.min(1.15, d.xy[1] + dy * 0.006)),
      ])
    else if (d.action === 'pan') setPan([d.xy[0] - dx * u, d.xy[1] + dy * u])
    else {
      const yaw = mode === 'wall' ? 0 : angle[0],
        pitch = mode === 'wall' ? 0 : angle[1],
        wx = (dx * u) / Math.cos(yaw),
        wy = (-dy * u + wx * Math.sin(yaw) * Math.sin(pitch)) / Math.cos(pitch)
      d.latest = [Math.round(d.xy[0] + wx), Math.round(d.xy[1] + wy)]
      setPreview({ id: d.id, x: d.latest[0], y: d.latest[1] })
    }
  }
  const finish = () => {
    const d = drag.current
    if (d?.moved && d.action === 'move') move(d.id, d.latest[0], d.latest[1], true)
    setPreview(null)
    drag.current = null
  }
  const label = (p: Piece, v: V3, text: string) => {
    const [x, y] = screen(cam, world(p, v), ...(size as [number, number]))
    return (
      <span className="port" style={{ left: x, top: y }}>
        <i />
        {text}
      </span>
    )
  }
  return (
    <section className="viewport">
      <div className="view-head">
        <div>
          <h2>Wall layout</h2>
          <small>
            {wallW} × {wallH} mm <b>·</b>{' '}
            {project.settings.skadis ? 'SKÅDIS pegboard' : 'Steel wall'}
          </small>
        </div>
        <div className="segment">
          <button className={mode === 'wall' ? 'active' : ''} onClick={() => setMode('wall')}>
            <Scan />
            Front
          </button>
          <button className={mode === 'orbit' ? 'active' : ''} onClick={() => setMode('orbit')}>
            <Box />
            3D view
          </button>
        </div>
      </div>
      <div
        className="drawing"
        ref={host}
        onPointerDown={down}
        onPointerMove={motion}
        onPointerUp={finish}
        onPointerCancel={finish}
        onWheel={(e) =>
          setZoom((z) => Math.max(0.5, Math.min(maxZoom, z * (e.deltaY < 0 ? 1.08 : 0.925))))
        }
      >
        {renderMode !== 'webgl' && <canvas ref={soft} />}
        {project.settings.skadis === 1 &&
          panels.map((p) => {
            const [x, y] = screen(
              cam,
              [p.x + 0.07 * p.width, p.y + 0.9 * p.height, 0],
              size[0],
              size[1],
            )
            return (
              <button
                key={p.id}
                className="panel-id"
                style={{ left: x, top: y }}
                aria-label={'Focus panel ' + p.id}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  setPan([p.x + p.width / 2 - wallW / 2, p.y + p.height / 2 - wallH / 2])
                  setZoom(
                    Math.max(wallH * 1.25, (wallW * 1.14 * size[1]) / size[0]) /
                      Math.max(p.height * 1.25, (p.width * 1.14 * size[1]) / size[0]),
                  )
                }}
              >
                {p.id}
              </button>
            )
          })}
        {project.pieces
          .filter((a) => bad.has(a.id) && !models[a.id])
          .map((a) => {
            const [x, y] = screen(cam, [a.x, a.y, a.shape.offset], size[0], size[1])
            return (
              <span key={a.id} className="placement-error" style={{ left: x, top: y }}>
                ⚠ {catalog[a.kind].name}
              </span>
            )
          })}
        {labels && sg && selectedPiece && (
          <>
            {sg.inlet &&
              label(
                selectedPiece,
                sg.inlet.pos,
                sg.stations ? 'IN ' + (selectedPiece.y + sg.inlet.pos[1]).toFixed(1) + ' mm' : 'IN',
              )}
            {sg.outlet &&
              label(
                selectedPiece,
                sg.outlet.pos,
                sg.alternate
                  ? 'OUT A'
                  : sg.stations
                    ? 'OUT ' + (selectedPiece.y + sg.outlet.pos[1]).toFixed(1) + ' mm'
                    : 'OUT',
              )}
            {mode === 'wall' &&
              hardware &&
              sg.stations?.map((s, i) => (
                <span key={i}>
                  {label(
                    selectedPiece,
                    s.pivot,
                    (project.settings.directHooks ? 'H' : 'F') + (i + 1) + ' · ' + s.height + ' mm',
                  )}
                  {s.slots.map((v, j) => {
                    const [x, y] = screen(
                      cam,
                      world(selectedPiece, v),
                      ...(size as [number, number]),
                    )
                    return <i key={j} className="used-slot" style={{ left: x, top: y }} />
                  })}
                </span>
              ))}
            {sg.alternate && label(selectedPiece, sg.alternate.pos, 'OUT B')}
          </>
        )}
        {!project.pieces.length && (
          <div className="empty-wall">
            <Magnet />
            <strong>Your wall is ready</strong>
            <span>Add an element from the library.</span>
          </div>
        )}
      </div>
      <div className="view-tools">
        <span className="hint">
          {mode === 'wall' ? <Move /> : <Rotate3D />}
          {mode === 'wall' ? 'Drag to place' : 'Drag wall to orbit'}
        </span>
        <div className="zoom">
          <button title="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, z / 1.25))}>
            <Minus />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button title="Zoom in" onClick={() => setZoom((z) => Math.min(maxZoom, z * 1.25))}>
            <Plus />
          </button>
          <i />
          <button
            title="Fit wall"
            onClick={() => {
              setZoom(1)
              setPan([0, 0])
              setAngle([-0.24, 0.46])
            }}
          >
            <Maximize />
          </button>
        </div>
        {!!project.settings.skadis && (
          <button
            className={'ports-toggle ' + (hardware ? 'on' : '')}
            aria-pressed={hardware}
            onClick={() => setHardware(!hardware)}
          >
            Mounts
          </button>
        )}
        <button
          className={'ports-toggle ' + (labels ? 'on' : '')}
          onClick={() => setLabels(!labels)}
        >
          Ports
        </button>
      </div>
    </section>
  )
}
