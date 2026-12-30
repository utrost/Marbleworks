import R from '@dimforge/rapier3d-compat'
import { universalFeet, world, settingsFor, type Project, type Models, type V3 } from './model'
let init: Promise<void> | undefined
export async function simulate(p: Project, models: Models) {
  await (init ??= R.init())
  const gate = p.pieces.find((a) => a.kind === 'turnout')
  const start =
    p.pieces.find((a) => a.kind === 'gridgate') ??
    p.pieces.find((a) => a.kind === 'start') ??
    gate ??
    p.pieces.find((a) => ['race', 'bucket', 'lift', 'loop', 'wheel', 'letters'].includes(a.kind)) ??
    (universalFeet(p.settings)
      ? p.pieces.find((a) => a.kind === 'straight' && !p.links.some((l) => l.to === a.id))
      : undefined)
  if (!start) throw Error('Place a start cup or a mechanism with an intake to release marbles.')
  if (p.pieces.some((a) => !models[a.id])) throw Error('Resolve geometry errors before simulation.')
  const sim = new R.World({ x: 0, y: -9.81, z: 0 })
  if (
    universalFeet(p.settings) ||
    p.pieces.some((a) => ['lift', 'finishflag', 'loop', 'wheel', 'letters'].includes(a.kind))
  ) {
    sim.lengthUnit = 0.02
    sim.numSolverIterations = 12
  }
  sim.timestep = 1 / 240
  const rotating: {
    body: R.RigidBody
    id: string
    axis: V3
    drive?: number
    latch?: number
    locked?: number
  }[] = []
  const slides: {
    body: R.RigidBody
    id: string
    origin: V3
    axis: V3
    travel: number
    pin: boolean
  }[] = []
  const winners = new Map<string, string>()
  const finishTriggers = new Set<number>()
  const rotation = (axis: V3, angle: number) => ({
    x: axis[0] * Math.sin(angle / 2),
    y: axis[1] * Math.sin(angle / 2),
    z: axis[2] * Math.sin(angle / 2),
    w: Math.cos(angle / 2),
  })
  for (const a of p.pieces) {
    const fixed = sim.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(a.x / 1000, a.y / 1000, 0),
    )
    for (const g of models[a.id].parts ?? [models[a.id]]) {
      const m = g.motion,
        pivot = m?.pivot ?? [0, 0, 0]
      const mesh = () =>
        R.ColliderDesc.trimesh(
          Float32Array.from(g.vertices, (v, i) => (v - pivot[i % 3]) / 1000),
          g.indices,
          a.kind === 'lift' ? undefined : R.TriMeshFlags.FIX_INTERNAL_EDGES,
        )
          .setFriction(0.45)
          .setRestitution(0.03)
      if (!m) {
        sim.createCollider(mesh().setCollisionGroups(0x00010004), fixed)
        continue
      }
      const [x, y, z] = world(a, m.pivot),
        axis = { x: m.axis[0], y: m.axis[1], z: m.axis[2] }
      const desc =
        m.drive || m.slide ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.dynamic()
      const rb = sim.createRigidBody(
        desc
          .setTranslation(x / 1000, y / 1000, z / 1000)
          .setRotation(rotation(m.axis, m.initial))
          .setAngularDamping(0.22)
          .setCanSleep(false),
      )
      if (m.boxes) {
        for (const b of m.boxes)
          sim.createCollider(
            R.ColliderDesc.cuboid(b.size[0] / 2000, b.size[1] / 2000, b.size[2] / 2000)
              .setTranslation(b.at[0] / 1000, b.at[1] / 1000, b.at[2] / 1000)
              .setDensity(480)
              .setFriction(0.34)
              .setCollisionGroups(0x00020004),
            rb,
          )
      } else if (m.hulls) {
        for (const hull of m.hulls) {
          const desc = R.ColliderDesc.convexHull(
            Float32Array.from(hull, (v, i) => (v - pivot[i % 3]) / 1000),
          )
          if (desc)
            sim.createCollider(
              desc.setDensity(550).setFriction(0.42).setCollisionGroups(0x00020004),
              rb,
            )
        }
      } else sim.createCollider(mesh().setDensity(550).setCollisionGroups(0x00020004), rb)
      if (m.latch) finishTriggers.add(rb.handle)
      if (m.slide) {
        slides.push({
          body: rb,
          id: a.id,
          origin: [x, y, z],
          axis: m.axis,
          travel: m.slide,
          pin: !!m.lockPin,
        })
        continue
      }
      if (!m.drive) {
        const joint = sim.createImpulseJoint(
          R.JointData.revolute(
            { x: pivot[0] / 1000, y: pivot[1] / 1000, z: pivot[2] / 1000 },
            { x: 0, y: 0, z: 0 },
            axis,
          ),
          fixed,
          rb,
          true,
        ) as R.RevoluteImpulseJoint
        if (m.limits) joint.setLimits(...m.limits)
      }
      rotating.push({ body: rb, id: a.id, axis: m.axis, drive: m.drive, latch: m.latch })
    }
  }
  const pos = world(start, models[start.id].spawn),
    r = settingsFor(start, p.settings).marble / 2
  let time = 0
  const count = p.settings.releaseCount,
    sideBySide = start.kind === 'race' || start.kind === 'gridgate',
    lane = start.shape.lanes ?? 0
  const released: R.RigidBody[] = []
  function release(index: number) {
    const born = time
    let arrival = 0
    const x = (pos[0] + (start!.kind === 'race' ? start!.direction * (r + 2) : 0)) / 1000,
      z = (pos[2] + (sideBySide ? ((index % 2 ? 1 : -1) * lane) / 2 : 0)) / 1000
    let y = (pos[1] + r + 1) / 1000
    while (
      released.some((b) => {
        const v = b.translation()
        return Math.hypot(x - v.x, y - v.y, z - v.z) < (2 * r + 0.1) / 1000
      })
    )
      y += (2 * r + 1) / 1000
    const body = sim.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setCanSleep(!universalFeet(p.settings))
        .setTranslation(x, y, z)
        .setCcdEnabled(true)
        .setAngularDamping(0.08),
    )
    const marble = sim.createCollider(
      R.ColliderDesc.ball(r / 1000)
        .setFriction(0.45)
        .setRestitution(0.035)
        .setCollisionGroups(0x00040007)
        .setDensity(2500),
      body,
    )
    released.push(body)
    let still = 0
    let lastContact: V3 = [pos[0], pos[1] + r, pos[2]]
    const sample = () => {
      const v = body.translation(),
        point: V3 = [v.x * 1000, v.y * 1000, v.z * 1000],
        vel = body.linvel()
      sim.contactPairsWith(marble, (other) =>
        sim.contactPair(marble, other, (manifold) => {
          if (manifold.numSolverContacts() > 0) {
            lastContact = point
            const handle = other.parent()?.handle
            if (arrival === 0 && handle !== undefined && finishTriggers.has(handle))
              arrival = time - born
          }
        }),
      )
      const speed = Math.hypot(vel.x, vel.y, vel.z)
      still = speed < 0.008 ? still + 1 : 0
      const caught = p.pieces.find((a) => {
        if (a.kind === 'finishflag') {
          const x = (point[0] - a.x) * a.direction
          return (
            winners.has(a.id) &&
            x > a.shape.length * 0.55 - r - 12 &&
            x <= a.shape.length &&
            Math.abs(point[2] - a.shape.offset) < (a.shape.lanes + 2 * r) / 2 &&
            Math.abs(point[1] - (a.y - (x / a.shape.length) * a.shape.fall + r)) < r + 2
          )
        }
        if (a.kind !== 'catch') return false
        const x = (point[0] - a.x) * a.direction,
          u = x / a.shape.length
        return (
          x > r &&
          u < 1 &&
          Math.abs(point[2] - a.shape.offset) < a.shape.width / 2 &&
          Math.abs(point[1] - (a.y - u * a.shape.fall + r)) < r + 1
        )
      })
      if (caught?.kind === 'catch' && arrival === 0) arrival = time - born
      const status =
        caught && still > 60
          ? caught.kind === 'finishflag'
            ? 'At finish'
            : 'Caught in tray'
          : point[1] < -r || point[0] < -r || point[0] > p.settings.wallW + r
            ? 'Left the run'
            : still > 180 &&
                !(
                  p.pieces.some((a) => a.kind === 'bucket') &&
                  time < ((count - 1) * p.settings.releaseDelay) / 1000 + 1
                )
              ? 'Marble stalled'
              : time > 60
                ? 'Time limit reached'
                : 'Rolling'
      return {
        point: status === 'Left the run' ? lastContact : point,
        status,
        time,
        tray: caught?.id ?? '',
        arrival,
      }
    }
    let last: ReturnType<typeof sample> | undefined
    return () => {
      if (!last || last.status === 'Rolling') last = sample()
      return last
    }
  }
  const balls = [release(0)]
  return {
    radius: r,
    step() {
      while (
        balls.length < count &&
        time >=
          ((sideBySide ? Math.floor(balls.length / 2) : balls.length) * p.settings.releaseDelay) /
            1000
      )
        balls.push(release(balls.length))
      for (const m of rotating)
        if (m.drive) m.body.setNextKinematicRotation(rotation(m.axis, time * m.drive))
      const shifts: Record<string, number> = {}
      for (const m of slides) {
        const distance =
          m.travel *
          (m.pin ? Number(winners.has(m.id)) : Math.min(1, Math.max(0, (time - 0.25) / 0.12)))
        const [x, y, z] = m.origin.map((v, i) => (v + m.axis[i] * distance) / 1000)
        m.body.setNextKinematicTranslation({ x, y, z })
        shifts[m.id + (m.pin ? '.pin' : '')] = distance
      }
      sim.step()
      time += sim.timestep
      const samples = balls.map((b) => b()),
        angles: Record<string, number> = shifts
      for (const m of rotating) {
        const q = m.body.rotation()
        angles[m.id] = 2 * Math.atan2(q.x * m.axis[0] + q.y * m.axis[1] + q.z * m.axis[2], q.w)
        if (m.latch && !m.locked && Math.abs(angles[m.id]) >= m.latch - 0.025) {
          m.locked = Math.sign(angles[m.id]) * m.latch
          m.body.setBodyType(R.RigidBodyType.Fixed, true)
          m.body.setRotation(rotation(m.axis, m.locked), true)
          winners.set(m.id, m.locked > 0 ? 'Front lane' : 'Rear lane')
        }
        if (m.locked) angles[m.id] = m.locked
      }
      const done = samples.length === count && samples.every((s) => s.status !== 'Rolling')
      const status = !done
        ? 'Rolling'
        : count === 1
          ? samples[0].status
          : count === 2
            ? samples.map((s, i) => (i ? 'Blue' : 'Amber') + ' · ' + s.status).join(' / ')
            : samples.filter((s) => s.status === 'Caught in tray').length +
              ' of ' +
              count +
              ' caught'
      return {
        ...samples[0],
        time,
        following: samples.slice(1).map((s) => s.point),
        angles,
        trays: samples.map((s) => s.tray),
        times: samples.map((s) => s.arrival),
        status:
          done && winners.size ? [...winners.values()].join(' / ') + ' wins · ' + status : status,
      }
    },
    free() {
      sim.free()
    },
  }
}
