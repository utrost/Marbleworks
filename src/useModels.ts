import { useEffect, useMemo, useRef, useState } from 'react'
import {
  blank,
  catalog,
  designKey,
  piece,
  type Project,
  type Kind,
  type Geometry,
  type Models,
} from './model'
import { possibleOverlaps, type Pair } from './interference'
const samples = Object.keys(catalog).map((k) => ({ ...piece(k as Kind, 300, 300), id: k })),
  standard = blank().settings
export function useModels(project: Project) {
  const cache = useRef(new Map<string, Geometry | string>()),
    pending = useRef(new Set<string>()),
    worker = useRef<Worker | null>(null)
  const [revision, tick] = useState(0),
    [failure, setFailure] = useState('')
  const sequence = useRef(0),
    [clashes, setClashes] = useState<Pair[]>([]),
    [checked, setChecked] = useState(false)
  useEffect(() => {
    const w = new Worker(new URL('./cad.worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    w.onmessage = ({ data }) => {
      if ('sequence' in data) {
        if (data.sequence === sequence.current) {
          setChecked(true)
          if (data.checkError) setFailure(data.checkError)
          else setClashes(data.clashes)
        }
        return
      }
      cache.current.set(data.key, data.error ?? data.model)
      pending.current.delete(data.key)
      tick((x) => x + 1)
    }
    w.onerror = () => setFailure('The geometry worker could not start. Reload this page to retry.')
    return () => {
      w.terminate()
      pending.current.clear()
    }
  }, [])
  const entries = useMemo(
    () =>
      [
        ...project.pieces.map((p) => ({ p, s: project.settings, sample: false })),
        ...samples.map((p) => ({
          p,
          s: {
            ...standard,
            skadis: project.settings.skadis,
            feet: project.settings.feet,
            inlineFeet: project.settings.inlineFeet,
            sideGrip: project.settings.sideGrip,
            directHooks: project.settings.directHooks,
          },
          sample: true,
        })),
      ].map((e) => ({ ...e, key: designKey(e.p, e.s) })),
    [project],
  )
  useEffect(() => {
    const active = new Set(entries.map((e) => e.key))
    if (cache.current.size > 180)
      for (const k of cache.current.keys()) if (!active.has(k)) cache.current.delete(k)
    for (const { p, s, key } of entries)
      if (!cache.current.has(key) && !pending.current.has(key)) {
        pending.current.add(key)
        worker.current?.postMessage({ piece: p, settings: s, key })
      }
  }, [entries])
  const result = useMemo(() => {
    const models: Models = {},
      thumbs: Models = {},
      errors: Record<string, string> = {}
    for (const { p, key, sample } of entries) {
      const v = cache.current.get(key)
      if (typeof v === 'string') {
        if (!sample) errors[p.id] = v
      } else if (v) (sample ? thumbs : models)[p.id] = v
    }
    return { models, thumbs, errors, failure }
  }, [entries, revision, failure])
  useEffect(() => {
    const id = ++sequence.current
    setChecked(false)
    setClashes((current) => (current.length ? [] : current))
    const timer = setTimeout(() => {
      const pairs = possibleOverlaps(project.pieces, result.models)
      if (!pairs.length) {
        setChecked(true)
        return
      }
      const ids = new Set(pairs.flat())
      const items = project.pieces
        .filter((p) => ids.has(p.id))
        .map((p) => ({ id: p.id, x: p.x, y: p.y, g: result.models[p.id] }))
      worker.current?.postMessage({ sequence: id, pairs, items })
    }, 140)
    return () => clearTimeout(timer)
  }, [project, result])
  return { ...result, clashes, checked }
}
