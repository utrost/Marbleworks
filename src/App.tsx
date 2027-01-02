import { sizeGrid, describeBase } from './panels'
import { useState, useRef, useMemo, useEffect, type ReactNode } from 'react'
import {
  Route,
  ChevronDown,
  ChevronRight,
  BookOpen,
  Search,
  Plus,
  SlidersHorizontal,
  Download,
  Check,
  Box,
  Settings2,
  X,
  Layers3,
  CircleDot,
  Magnet,
  RotateCcw,
  Play,
  Pause,
  FolderOpen,
  FileDown,
  FilePlus2,
  Trash2,
  Copy,
  CheckCheck,
  AlertTriangle,
  Pencil,
  ArrowLeftRight,
  Link2,
  Unlink2,
  PanelsTopLeft,
  Save,
  Package,
  Grid2X2,
} from 'lucide-react'
import {
  catalog,
  blank,
  example,
  raceExample,
  valleyExample,
  rowExample,
  sideGripExample,
  pegRaceExample,
  stuntExample,
  feetExample,
  directExample,
  gridFields,
  mountingSettings,
  panelExample,
  convertToFeet,
  gradeField,
  universalFeet,
  boardFields,
  runFields,
  exits,
  newPieceId,
  piece,
  physical,
  dimensions,
  packingFields,
  offsetField,
  readProject,
  settingsFor,
  aligned,
  compatible,
  world,
  type Field,
  type Project,
  type Piece,
  type Kind,
  type V3,
} from './model'
import { useModels } from './useModels'
import { Viewport, Thumbnail } from './Viewport'
import {
  isSelectedExport,
  makeExport,
  download,
  sizeOf,
  pack,
  assemblyNotes,
  type ExportMode,
} from './export'
import type { simulate } from './simulation'
const exampleName = new URLSearchParams(location.search).get('example')
const storage =
  exampleName === 'v6' ||
  exampleName === 'sidegrip' ||
  exampleName === 'row' ||
  exampleName === 'panels' ||
  exampleName === 'feet' ||
  exampleName === 'stunts' ||
  exampleName === 'grandprix' ||
  exampleName === 'valley' ||
  exampleName === 'switchyard'
    ? 'marbleworks.' + exampleName + '.v1'
    : 'marbleworks.project.v1'
function initial() {
  try {
    const raw = localStorage.getItem(storage)
    if (raw) return readProject(JSON.parse(raw))
  } catch {}
  if (exampleName === 'sidegrip') return sideGripExample()
  if (exampleName === 'row') return rowExample()
  if (exampleName === 'panels') return panelExample()
  if (exampleName === 'stunts') return stuntExample()
  if (exampleName === 'grandprix') return pegRaceExample()
  if (exampleName === 'switchyard') return raceExample()
  if (exampleName === 'feet') return feetExample()
  return exampleName === 'valley' ? valleyExample() : directExample()
}
function Numeric({ f, value, change }: { f: Field; value: number; change: (v: number) => void }) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  function commit() {
    const n = Number(draft)
    if (!draft.trim() || !Number.isFinite(n)) {
      setDraft(String(value))
      return
    }
    const v = Math.max(f.min, Math.min(f.max, Number((Math.round(n / f.step) * f.step).toFixed(3))))
    setDraft(String(v))
    if (v !== value) change(v)
  }
  return (
    <label className="numeric">
      <span>{f.label}</span>
      <span className="number-box">
        <input
          type="number"
          aria-label={f.label}
          min={f.min}
          max={f.max}
          step={f.step}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        {f.unit && <small>{f.unit}</small>}
      </span>
    </label>
  )
}
function Dialog({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close dialog" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
function FeetConversion({
  direct,
  sideGrip,
  original,
  apply,
  cancel,
}: {
  sideGrip: boolean
  direct: boolean
  original: Project
  apply: (p: Project) => void
  cancel: () => void
}) {
  const next = useMemo(
    () => convertToFeet(original, sideGrip, direct),
    [original, sideGrip, direct],
  )
  const { models, errors, failure, clashes, checked } = useModels(next)
  const ready = checked && next.pieces.every((a) => models[a.id] || errors[a.id])
  return (
    <div className="dialog-body">
      <p>Review the recalculated feet and connections before replacing this layout.</p>
      {!ready && <p>Calculating supports…</p>}
      {failure && <p className="warning">{failure}</p>}
      {next.pieces.map((a, i) => (
        <p key={a.id}>
          {i + 1}. {catalog[a.kind].name} ·{' '}
          {errors[a.id] ??
            (models[a.id]?.stations?.map((s) => s.height + ' mm').join(' / ') || '…')}
        </p>
      ))}
      {clashes.map(([a, b]) => (
        <p className="warning" key={a + b}>
          Overlapping mounts or elements · {next.pieces.findIndex((x) => x.id === a) + 1} /{' '}
          {next.pieces.findIndex((x) => x.id === b) + 1}
        </p>
      ))}
      {ready &&
        next.links.map((l, i) => {
          const a = next.pieces.find((p) => p.id === l.from)!,
            b = next.pieces.find((p) => p.id === l.to)!
          const fits =
            models[a.id] &&
            models[b.id] &&
            aligned(a, models[a.id], b, models[b.id], l.drop, l.branch)
          return (
            <p key={i} className={fits ? 'help' : 'warning'}>
              {next.pieces.indexOf(a) + 1} → {next.pieces.indexOf(b) + 1} ·{' '}
              {fits ? 'Aligned' : 'Realignment required'}
            </p>
          )
        })}
      <div className="actions">
        <button onClick={cancel}>Cancel</button>
        <button
          className="primary"
          disabled={!ready || !!failure || Object.keys(errors).length > 0}
          onClick={() => apply(next)}
        >
          {direct
            ? 'Apply V6 direct hooks'
            : sideGrip
              ? 'Apply wall-side clips'
              : 'Apply universal feet'}
        </button>
      </div>
    </div>
  )
}
function App() {
  const [rear, setRear] = useState<'seated' | 'lifted'>('lifted')
  const [project, setProject] = useState(initial),
    [sel, setSel] = useState(
      () =>
        project.pieces.find((a) => a.kind === 'turnout')?.id ??
        project.pieces.find((a) => a.kind === 'valley')?.id ??
        project.pieces.find((a) => a.kind === 'straight')?.id ??
        project.pieces[0]?.id ??
        '',
    )
  const [search, find] = useState(''),
    [category, filter] = useState('All'),
    [tab, setTab] = useState(
      exampleName === 'sidegrip' || exampleName === 'v6' ? 'Mount' : 'Geometry',
    ),
    [modal, show] = useState(''),
    [menu, setMenu] = useState(false),
    [side, setSide] = useState(''),
    [notice, notify] = useState(''),
    [saved, setSaved] = useState(true)
  const [out, setOut] = useState<ExportMode>('plates'),
    [connect, setConnect] = useState(''),
    [branch, setBranch] = useState(0),
    [gap, setGap] = useState(false),
    [exportError, setExportError] = useState(''),
    [snap, setSnap] = useState(true)
  const [ball, setBall] = useState<V3 | null>(null),
    [following, setFollowing] = useState<V3[]>([]),
    [angles, setAngles] = useState<Record<string, number>>({}),
    [times, setTimes] = useState<number[]>([]),
    [ballR, setBallR] = useState(8),
    [status, setStatus] = useState('Ready'),
    [seconds, setSeconds] = useState(0)
  const engine = useRef<Awaited<ReturnType<typeof simulate>> | null>(null),
    clock = useRef(0),
    token = useRef(0)
  const input = useRef<HTMLInputElement>(null),
    menuEl = useRef<HTMLDivElement>(null)
  const { models, thumbs, errors, failure, clashes } = useModels(project)
  const a = project.pieces.find((p) => p.id === sel),
    g = models[sel],
    h = a ? settingsFor(a, project.settings) : project.settings
  const broken = useMemo(
    () =>
      project.links.filter((l) => {
        const s = project.pieces.find((a) => a.id === l.from),
          d = project.pieces.find((a) => a.id === l.to)
        return (
          s &&
          d &&
          models[s.id] &&
          models[d.id] &&
          !aligned(s, models[s.id], d, models[d.id], l.drop, l.branch)
        )
      }),
    [project, models],
  )
  const bad = useMemo(
    () =>
      new Set([
        ...broken.flatMap((l) => [l.from, l.to]),
        ...clashes.flat(),
        ...Object.keys(errors),
      ]),
    [broken, clashes, errors],
  )
  const issues = useMemo(() => {
    const list = Object.entries(errors).map(([id, msg]) => ({ id, msg }))
    for (const l of broken)
      list.push({
        id: l.to,
        msg: 'Connection is misaligned. Realign the inlet with its upstream outlet.',
      })
    for (const [a, b] of clashes) {
      const other = project.pieces.find((p) => p.id === a)
      if (other && project.pieces.some((p) => p.id === b))
        list.push({
          id: b,
          msg:
            'The printed solid overlaps ' + catalog[other.kind].name + '. Move one of the pieces.',
        })
    }
    for (const p of project.pieces) {
      const m = models[p.id]
      if (!m) continue
      try {
        pack(project, [p], models)
      } catch (e) {
        list.push({ id: p.id, msg: (e as Error).message })
      }
      if (
        m.min[0] + p.x < -0.5 ||
        m.max[0] + p.x > project.settings.wallW + 0.5 ||
        m.min[1] + p.y < -0.5 ||
        m.max[1] + p.y > project.settings.wallH + 0.5
      )
        list.push({ id: p.id, msg: 'Part extends beyond the board.' })
    }
    return list
  }, [errors, broken, project, models, clashes])
  const ready = project.pieces.length > 0 && project.pieces.every((p) => models[p.id])
  const exportWarning =
    exportError || failure || (isSelectedExport(out) ? errors[sel] : Object.values(errors)[0])
  const running = status === 'Rolling' || status === 'Loading'
  function reset() {
    token.current++
    cancelAnimationFrame(clock.current)
    engine.current?.free()
    engine.current = null
    setBall(null)
    setFollowing([])
    setAngles({})
    setTimes([])
    setStatus('Ready')
    setSeconds(0)
  }
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(project))
      setSaved(true)
    } catch {
      setSaved(false)
    }
    reset()
  }, [project])
  useEffect(
    () => () => {
      token.current++
      cancelAnimationFrame(clock.current)
      engine.current?.free()
    },
    [],
  )
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => notify(''), 4500)
    return () => clearTimeout(id)
  }, [notice])
  useEffect(() => {
    if (!menu) return
    const fn = (e: MouseEvent) => {
      if (!menuEl.current?.contains(e.target as Node)) setMenu(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('click', fn)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('click', fn)
      window.removeEventListener('keydown', key)
    }
  }, [menu])
  function select(id: string) {
    setSel(id)
    setConnect('')
    setBranch(0)
  }
  function edit(id: string, patch: Partial<Piece>) {
    setProject((p) => ({
      ...p,
      pieces: p.pieces.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }))
  }
  function replace(p: Project) {
    setProject(p)
    select(p.pieces[0]?.id ?? '')
    setSide('')
    setMenu(false)
    show('')
  }
  function add(kind: Kind) {
    const b = piece(
      kind,
      Math.round(project.settings.wallW * 0.32),
      Math.round(project.settings.wallH * 0.55),
    )
    setProject((p) => ({ ...p, pieces: [...p.pieces, b] }))
    select(b.id)
    setTab('Geometry')
    setSide('')
    notify(catalog[kind].name + ' added')
  }
  function duplicate() {
    if (!a) return
    const b = { ...a, id: newPieceId(), x: a.x + 10, y: a.y - 20 }
    setProject((p) => ({ ...p, pieces: [...p.pieces, b] }))
    select(b.id)
  }
  function remove() {
    if (!a) return
    const rest = project.pieces.filter((p) => p.id !== sel)
    setProject((p) => ({
      ...p,
      pieces: rest,
      links: p.links.filter((l) => l.to !== sel && l.from !== sel),
    }))
    select(rest[0]?.id ?? '')
  }
  function joined(
    p: Project,
    moving: Piece,
    other: Piece,
    upstream: boolean,
    drop: boolean,
    branch = 0,
  ) {
    const s = upstream ? moving : other,
      d = upstream ? other : moving,
      exit = exits(models[s.id])[branch],
      entry = models[d.id]?.inlet
    if (!exit || !entry || (!drop && !compatible(exit, entry))) return
    const u = world(s, exit.pos),
      v = world(d, entry.pos),
      sign = upstream ? -1 : 1,
      depth = moving.shape.offset + (u[2] - v[2]) * sign
    if (depth < offsetField.min || depth > offsetField.max) return
    const changed = {
      ...moving,
      x: moving.x + sign * (u[0] - v[0]),
      y: moving.y + sign * (u[1] - v[1] - (drop ? 18 : 0)),
      shape: { ...moving.shape, offset: depth },
    }
    return {
      ...p,
      pieces: p.pieces.map((a) => (a.id === moving.id ? changed : a)),
      links: [
        ...p.links.filter((l) => (l.from !== s.id || (l.branch ?? 0) !== branch) && l.to !== d.id),
        { from: s.id, to: d.id, drop, branch },
      ],
    }
  }
  function move(id: string, x: number, y: number, final: boolean) {
    const b = project.pieces.find((a) => a.id === id)
    if (!b) return
    const moving = { ...b, x, y },
      base = { ...project, pieces: project.pieces.map((a) => (a.id === id ? moving : a)) }
    if (final && snap && models[id]) {
      const candidates: { other: Piece; up: boolean; distance: number; branch: number }[] = []
      for (const other of base.pieces) {
        if (other.id === id || !models[other.id]) continue
        for (const up of [true, false])
          for (const [branch, u] of exits(up ? models[id] : models[other.id]).entries()) {
            const v = up ? models[other.id].inlet : models[id].inlet
            if (!u || !v || !compatible(u, v)) continue
            const left = world(up ? moving : other, u.pos),
              right = world(up ? other : moving, v.pos),
              distance = Math.hypot(left[0] - right[0], left[1] - right[1])
            if (distance < 10) candidates.push({ other, up, distance, branch })
          }
      }
      for (const c of candidates.sort((a, b) => a.distance - b.distance)) {
        const result = joined(base, moving, c.other, c.up, false, c.branch)
        if (result) {
          setProject(result)
          return
        }
      }
    }
    setProject(base)
  }
  async function play() {
    if (status === 'Rolling') {
      cancelAnimationFrame(clock.current)
      setStatus('Paused')
      return
    }
    const seq = ++token.current
    try {
      if (status !== 'Paused' || !engine.current) {
        engine.current?.free()
        engine.current = null
        setStatus('Loading')
        const mod = await import('./simulation')
        const v = await mod.simulate(project, models)
        if (seq !== token.current) {
          v.free()
          return
        }
        engine.current = v
        setBallR(v.radius)
      }
      let last = performance.now(),
        carry = 0
      setStatus('Rolling')
      const frame = (now: number) => {
        if (seq !== token.current || !engine.current) return
        carry += Math.min(0.08, (now - last) / 1000)
        last = now
        while (carry >= 1 / 240) {
          const f = engine.current.step()
          carry -= 1 / 240
          setBall(f.point)
          setFollowing(f.following)
          setAngles(f.angles)
          setTimes(f.times)
          setSeconds(f.time)
          if (f.status !== 'Rolling') {
            setStatus(f.status)
            return
          }
        }
        clock.current = requestAnimationFrame(frame)
      }
      clock.current = requestAnimationFrame(frame)
    } catch (e) {
      if (seq === token.current) {
        reset()
        notify((e as Error).message)
      }
    }
  }
  function exportFile() {
    try {
      const file = makeExport(out, project, models, sel)
      download(file.name, file.bytes)
      show('')
      notify('Downloaded ' + file.name)
    } catch (e) {
      setExportError((e as Error).message)
    }
  }
  const list = (Object.keys(catalog) as Kind[]).filter(
    (k) =>
      catalog[k].name.toLowerCase().includes(search.toLowerCase()) &&
      (category === 'All' ||
        (category === 'Tracks'
          ? [
              'loop',
              'straight',
              'drop',
              'turn',
              'wave',
              'zigzag',
              'stairs',
              'bridge',
              'valley',
              'laneshift',
              'tunnel',
            ].includes(k)
          : [
              'funnel',
              'spiral',
              'start',
              'catch',
              'race',
              'bucket',
              'lift',
              'turnout',
              'pegmaze',
              'wheel',
              'letters',
              'gridgate',
              'finishflag',
            ].includes(k))),
  )
  const title = a ? catalog[a.kind].name : 'Select an element'
  const hardwareField = (f: Field) => (
    <div className="override" key={f.key}>
      <Numeric
        f={f}
        value={h[f.key]}
        change={(v) => a && edit(a.id, { overrides: { ...a.overrides, [f.key]: v } })}
      />
      {a && Object.hasOwn(a.overrides, f.key) && (
        <button
          className="inherit"
          onClick={() => {
            const vals = { ...a.overrides }
            delete vals[f.key]
            edit(a.id, { overrides: vals })
          }}
        >
          Use project default
        </button>
      )}
    </div>
  )
  const normalField = (f: Field) =>
    f.key === 'letter' ? (
      <label key={f.key} className="numeric">
        Letter
        <select
          aria-label="Letter"
          value={a!.shape.letter}
          onChange={(e) => edit(sel, { shape: { ...a!.shape, letter: Number(e.target.value) } })}
        >
          {Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', (value, i) => (
            <option key={value} value={i}>
              {value}
            </option>
          ))}
        </select>
      </label>
    ) : (
      <Numeric
        key={f.key}
        f={f}
        value={a!.shape[f.key]}
        change={(v) => edit(sel, { shape: { ...a!.shape, [f.key]: v } })}
      />
    )
  const startExport = () => {
    if (!universalFeet(project.settings) && (out === 'element' || out === 'hardware'))
      setOut('piece')
    setExportError('')
    show('Export for printing')
  }
  return (
    <div className="studio">
      <header className="top">
        <div className="brand" title="Marbleworks">
          <span className="brand-icon">
            <Route />
          </span>
          <strong>Marbleworks</strong>
        </div>
        <i className="head-rule" />
        <div className="project-menu" ref={menuEl}>
          <button
            className="project-trigger"
            aria-expanded={menu}
            title={project.name}
            onClick={() => setMenu(!menu)}
          >
            <span>{project.name}</span>
            <ChevronDown />
          </button>
          {menu && (
            <div className="dropdown">
              <button
                onClick={() => {
                  show('Project settings')
                  setMenu(false)
                }}
              >
                <Pencil />
                Project settings
              </button>
              <button
                onClick={() => {
                  download(project.name + '.marbleworks.json', JSON.stringify(project, null, 2))
                  setMenu(false)
                }}
              >
                <FileDown />
                Save project file
              </button>
              <button
                onClick={() => {
                  input.current?.click()
                  setMenu(false)
                }}
              >
                <FolderOpen />
                Open project file
              </button>
              <a href="./docs/">
                <BookOpen /> Designer guide
              </a>
              <hr />
              <button
                onClick={() => {
                  show('Load V6 workshop')
                  setMenu(false)
                }}
              >
                <Route />
                Load V6 workshop
              </button>
              <button
                onClick={() => {
                  show('Load Switchyard race')
                  setMenu(false)
                }}
              >
                <Route />
                Load Switchyard race
              </button>
              <button
                onClick={() => {
                  show('Load Pegboard Grand Prix')
                  setMenu(false)
                }}
              >
                <Route />
                Load Pegboard Grand Prix
              </button>
              <button
                onClick={() => {
                  show('Load wall-side trial')
                  setMenu(false)
                }}
              >
                <Route />
                Load wall-side trial
              </button>
              <button
                onClick={() => {
                  show('Load single-row run')
                  setMenu(false)
                }}
              >
                <Route />
                Load single-row run
              </button>
              <button
                onClick={() => {
                  show('Load feet workshop')
                  setMenu(false)
                }}
              >
                <Route />
                Load feet workshop
              </button>
              <button
                onClick={() => {
                  show('Load four-by-two wall')
                  setMenu(false)
                }}
              >
                <Route />
                Load 4 × 2 wall
              </button>
              <button
                onClick={() => {
                  show('Load Loop and letters')
                  setMenu(false)
                }}
              >
                <Route /> Load Loop and letters
              </button>
              <button
                onClick={() => {
                  show('Load Valley run')
                  setMenu(false)
                }}
              >
                <Route />
                Load Valley run
              </button>
              <button
                onClick={() => {
                  show('New blank wall')
                  setMenu(false)
                }}
              >
                <FilePlus2 />
                New blank wall
              </button>
              <button
                onClick={() => {
                  show('Load example run')
                  setMenu(false)
                }}
              >
                <Route />
                Load example run
              </button>
            </div>
          )}
        </div>
        <div className="header-end">
          <span className="save-state">
            <CheckCheck />
            {saved ? 'Saved locally' : 'Local save unavailable'}
          </span>
          <button
            className="settings-top"
            title="Project settings"
            onClick={() => show('Project settings')}
          >
            <Settings2 />
          </button>
          <button className="primary" onClick={startExport}>
            <Download />
            Export 3MF
          </button>
        </div>
      </header>
      <input
        ref={input}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          try {
            replace(readProject(JSON.parse(await file.text())))
            notify('Project opened')
          } catch (err) {
            notify((err as Error).message)
          }
        }}
      />
      <nav className="mobile-tabs" aria-label="Workspace views">
        <button aria-pressed={side === ''} aria-controls="wall-view" onClick={() => setSide('')}>
          <PanelsTopLeft /> Wall
        </button>
        <button
          aria-pressed={side === 'library'}
          aria-controls="library-view"
          onClick={() => setSide('library')}
        >
          <BookOpen /> Library
        </button>
        <button
          aria-pressed={side === 'inspector'}
          aria-controls="inspector-view"
          onClick={() => setSide('inspector')}
        >
          <SlidersHorizontal /> Inspector
        </button>
      </nav>
      <main data-view={side || 'wall'}>
        <aside id="library-view" className="library sidebar">
          <div className="panel-title">
            <BookOpen />
            <h2>Element library</h2>
          </div>
          <div className="library-input">
            <Search />
            <input
              placeholder="Find an element…"
              aria-label="Find an element"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </div>
          <div className="filters">
            {['All', 'Tracks', 'Features'].map((f) => (
              <button key={f} className={category === f ? 'chosen' : ''} onClick={() => filter(f)}>
                {f}
              </button>
            ))}
          </div>
          <div className="catalog">
            {list.map((k) => (
              <button
                className="card"
                key={k}
                onClick={() => add(k)}
                title={'Add ' + catalog[k].name}
              >
                <div className="card-art">
                  <Thumbnail g={thumbs[k]} kind={k} />
                  <span className="add">
                    <Plus />
                  </span>
                </div>
                <span>{catalog[k].name}</span>
              </button>
            ))}
            {!list.length && <p>No matching elements.</p>}
          </div>
          <div className="library-foot">
            <button onClick={() => show('Project settings')}>
              <SlidersHorizontal />
              Project settings
              <ChevronRight />
            </button>
          </div>
        </aside>
        <div id="wall-view" className="center">
          <Viewport
            project={project}
            models={models}
            selected={sel}
            select={select}
            move={move}
            ball={ball}
            following={following}
            angles={angles}
            ballRadius={ballR}
            bad={bad}
            locked={running}
          />
          <section className="simulation">
            <div className="sim-icon">
              <CircleDot />
            </div>
            <div className="sim-info">
              <h3>Marble simulation</h3>
              <span>
                {status === 'Ready' ? 'Ready to release' : status} <b>·</b> {seconds.toFixed(2)} s
              </span>
              {times.length === 2 && times.every((t) => t > 0) && (
                <span>
                  Travel time · Amber {times[0].toFixed(2)} s · Blue {times[1].toFixed(2)} s
                </span>
              )}
            </div>
            <div className="sim-buttons">
              <button className="icon reset" title="Reset simulation" onClick={reset}>
                <RotateCcw />
              </button>
              <button className="release" disabled={!ready || status === 'Loading'} onClick={play}>
                {status === 'Rolling' ? <Pause /> : <Play />}
                {status === 'Rolling'
                  ? 'Pause'
                  : status === 'Paused'
                    ? 'Resume'
                    : project.settings.releaseCount > 1
                      ? 'Release ' + project.settings.releaseCount + ' marbles'
                      : 'Release marble'}
              </button>
            </div>
          </section>
        </div>
        <aside id="inspector-view" className="inspector sidebar">
          <div className="panel-title">
            <SlidersHorizontal />
            <h2>Inspector</h2>
          </div>
          {a ? (
            <>
              <div className="selected-card">
                <div className="selected-meta">
                  <span className="swatch" style={{ background: catalog[a.kind].color }} />
                  {catalog[a.kind].group} element
                </div>
                <div className="selection-row">
                  <h3>{title}</h3>
                  <select
                    value={sel}
                    aria-label="Select placed element"
                    onChange={(e) => select(e.target.value)}
                  >
                    {project.pieces.map((p, i) => (
                      <option key={p.id} value={p.id}>
                        {i + 1}. {catalog[p.kind].name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </div>
              </div>
              <div className="inspector-tabs">
                {['Geometry', 'Mount'].map((t) => (
                  <button className={t === tab ? 'active' : ''} key={t} onClick={() => setTab(t)}>
                    {t === 'Geometry' ? <Box /> : <Magnet />}
                    {t}
                  </button>
                ))}
              </div>
              <div className="inspector-content" key={a.id}>
                {errors[a.id] && <p className="warning">{errors[a.id]}</p>}
                <div className="section-title">
                  {tab === 'Geometry'
                    ? 'Dimensions'
                    : h.skadis
                      ? 'SKÅDIS mounting'
                      : 'Magnetic mounting'}
                </div>
                {tab === 'Geometry' ? (
                  <>
                    {catalog[a.kind].fields
                      .filter(
                        (f) => !(universalFeet(h) && a.kind === 'straight' && f.key === 'fall'),
                      )
                      .map(normalField)}
                    {universalFeet(h) && a.kind === 'straight' && (
                      <>
                        <Numeric
                          f={gradeField}
                          value={a.shape.grade ?? gradeField.initial}
                          change={(v) => edit(sel, { shape: { ...a.shape, grade: v } })}
                        />
                        {g?.stations && (
                          <p className="help">
                            {g.incline?.toFixed(2)}° achieved ·{' '}
                            {Math.abs(g.stations[1].pivot[0] - g.stations[0].pivot[0]).toFixed(0)}{' '}
                            mm between supports ·{' '}
                            {g.stations.map((s) => s.height + ' mm').join(' / ')}{' '}
                            {h.directHooks ? 'hooks' : 'feet'}
                          </p>
                        )}
                        {g?.parts?.[0] && (
                          <button
                            className="small-btn"
                            onClick={() => {
                              try {
                                const file = makeExport(
                                  'piece',
                                  project,
                                  { [a.id]: g.parts![0] },
                                  a.id,
                                )
                                download('straight-' + a.shape.length + 'mm.3mf', file.bytes)
                              } catch (e) {
                                notify((e as Error).message)
                              }
                            }}
                          >
                            Download straight rail only
                          </button>
                        )}
                      </>
                    )}
                    <div className="flip">
                      <span>
                        {universalFeet(h) && a.kind === 'straight'
                          ? 'Reverse incline'
                          : 'Travel direction'}
                      </span>
                      <button
                        onClick={() => {
                          const direction = a.direction === 1 ? -1 : 1
                          if (universalFeet(h) && a.kind === 'straight' && g?.outlet)
                            edit(sel, { direction, x: a.x + g.outlet.pos[0] })
                          else edit(sel, { direction })
                        }}
                      >
                        <ArrowLeftRight />
                        {a.direction === 1 ? 'Right' : 'Left'}
                      </button>
                    </div>
                    {['turn', 'spiral', 'laneshift'].includes(a.kind) && (
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={a.inward}
                          onChange={(e) => edit(sel, { inward: e.target.checked })}
                        />
                        Bend toward wall
                      </label>
                    )}
                    <details>
                      <summary>Track profile</summary>
                      {physical.slice(0, 4).map(hardwareField)}
                    </details>
                    <details>
                      <summary>Placement & connections</summary>
                      {(['x', 'y'] as const).map((k) => (
                        <Numeric
                          key={k}
                          f={{
                            key: k,
                            label: k === 'x' ? 'Wall X' : 'Wall Y',
                            unit: 'mm',
                            min: -2000,
                            max: Math.max(
                              4000,
                              k === 'x' ? project.settings.wallW : project.settings.wallH,
                            ),
                            step: 1,
                            initial: 0,
                          }}
                          value={a[k]}
                          change={(v) => edit(sel, { [k]: v })}
                        />
                      ))}
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={snap}
                          onChange={(e) => setSnap(e.target.checked)}
                        />
                        Snap nearby ends
                      </label>
                      {g?.outlet && (
                        <>
                          {g.alternate && (
                            <label>
                              Outlet
                              <select
                                className="connect-list"
                                value={branch}
                                onChange={(e) => setBranch(Number(e.target.value))}
                              >
                                <option value={0}>Outlet A</option>
                                <option value={1}>Outlet B</option>
                              </select>
                            </label>
                          )}
                          <select
                            className="connect-list"
                            aria-label="Downstream element"
                            value={connect}
                            onChange={(e) => setConnect(e.target.value)}
                          >
                            <option value="">Choose downstream element</option>
                            {project.pieces
                              .filter((p) => p.id !== sel && models[p.id]?.inlet)
                              .map((p) => (
                                <option key={p.id} value={p.id}>
                                  {project.pieces.indexOf(p) + 1}. {catalog[p.kind].name}
                                </option>
                              ))}
                          </select>
                          <label className="check">
                            <input
                              type="checkbox"
                              checked={gap}
                              onChange={(e) => setGap(e.target.checked)}
                            />
                            Allow an 18 mm drop
                          </label>
                          <button
                            className="small-btn"
                            disabled={!connect}
                            onClick={() => {
                              const b = project.pieces.find((p) => p.id === connect)
                              if (!b) return
                              const result = joined(project, b, a, false, gap, branch)
                              if (result) setProject(result)
                              else notify('Ports have incompatible directions or wall offsets.')
                            }}
                          >
                            <Link2 />
                            Align downstream piece
                          </button>
                        </>
                      )}
                      {project.links.some((l) => l.from === sel || l.to === sel) && (
                        <button
                          className="small-btn"
                          onClick={() =>
                            setProject((p) => ({
                              ...p,
                              links: p.links.filter((l) => l.from !== sel && l.to !== sel),
                            }))
                          }
                        >
                          <Unlink2 />
                          Disconnect element
                        </button>
                      )}
                    </details>
                  </>
                ) : (
                  <>
                    {normalField(offsetField)}
                    {universalFeet(h) ? (
                      <>
                        <p className="help">
                          {h.directHooks
                            ? 'Seat each hook in its listed slot. Lower the rear sockets over both pairs of pins until they latch and rest on the support noses. Pinch the spring pins to lift the element off.'
                            : h.sideGrip
                              ? 'Lower the rear buttons into the feet and press a keeper onto each fork. Lift both keepers to remove the element.'
                              : h.inlineFeet
                                ? 'The track lifts off its grip clips. Both feet use the same clip and twin-seat base. The signed height is relative to the selected slot row.'
                                : g?.stations?.[0]?.compact
                                  ? 'Compact twin carrier · the track is too short for two full hook bases at these grip locations. Swap risers individually.'
                                  : 'Separate two-hook bases, interchangeable feet and grip clips.'}
                        </p>
                        {!!(h.directHooks || h.sideGrip) && g && (
                          <>
                            <Thumbnail kind={a.kind} g={g} rear={rear} />
                            <div className="segment" aria-label="Rear mounting view">
                              {(['seated', 'lifted'] as const).map((v) => (
                                <button
                                  key={v}
                                  className={rear === v ? 'active' : ''}
                                  aria-pressed={rear === v}
                                  onClick={() => setRear(v)}
                                >
                                  {v === 'seated' ? 'Seated' : 'Lifted off'}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                        {g?.stations?.map((s, i) => (
                          <p key={i} className="help">
                            {h.directHooks ? 'Hook' : 'Foot'} {i + 1} · {s.height} mm · reach{' '}
                            {s.pivot[2].toFixed(1)} mm ·{' '}
                            {h.directHooks
                              ? s.fixed
                                ? 'locating socket'
                                : 'sliding socket'
                              : h.sideGrip
                                ? s.fixed
                                  ? 'locating fork'
                                  : 'sliding fork'
                                : s.fixed
                                  ? 'lock with wedge'
                                  : 'sliding end'}
                            <br />
                            Panel {describeBase(s.base)} mm from lower left
                            {s.seat && (
                              <>
                                {' '}
                                · {s.seat.side} seat · foot X {s.seat.offset} mm
                              </>
                            )}
                          </p>
                        ))}
                        <a
                          href={
                            h.directHooks
                              ? './feet/direct-hook-v6-pair.3mf'
                              : h.sideGrip
                                ? './feet/wall-side-fit-kit.zip'
                                : './feet/fit-kit.zip'
                          }
                          download
                        >
                          {h.directHooks
                            ? 'Download V6 reference hooks (0 + 2 mm)'
                            : h.sideGrip
                              ? 'Download wall-side fit kit'
                              : 'Download the 0 / 3 / 6 mm fit kit'}
                        </a>
                      </>
                    ) : h.skadis ? (
                      <>
                        <p className="help">
                          {g?.legacyBase && (
                            <>
                              Panel {describeBase(g.legacyBase)} mm from lower left.
                              <br />
                            </>
                          )}
                          The bracket seats in two adjacent slots. Slide the track down onto its
                          rail. Moving the track recalculates its support to keep the hooks on the
                          grid.
                        </p>
                        <button
                          className="small-btn"
                          disabled={!g}
                          onClick={() => {
                            const bracket = g?.parts?.find((s) => s.label?.includes('SKÅDIS'))
                            if (bracket) {
                              try {
                                const file = makeExport('piece', project, { [a.id]: bracket }, a.id)
                                download('skadis-fit-bracket.3mf', file.bytes)
                              } catch (e) {
                                notify((e as Error).message)
                              }
                            }
                          }}
                        >
                          Download test bracket
                        </button>
                      </>
                    ) : (
                      <>
                        {physical.slice(4).map(hardwareField)}
                        <p className="help">
                          Glue disc magnets into the rear pockets after printing.
                        </p>
                      </>
                    )}
                  </>
                )}
                <div className="section-title print-title">
                  <Box />
                  Print details
                </div>
                <div className="stat">
                  <span>Dimensions</span>
                  <strong>
                    {g
                      ? sizeOf(g)
                          .map((v) => Math.ceil(v))
                          .join(' × ') + ' mm'
                      : '—'}
                  </strong>
                </div>
                <div className="stat">
                  <span>Mount</span>
                  <strong>
                    {h.skadis
                      ? 'Two-hook bracket'
                      : h.count + ' × Ø' + h.magnet + ' × ' + h.magnetDepth + ' mm'}
                  </strong>
                </div>
                <div className="stat">
                  <span>Orientation</span>
                  <strong>{g?.parts ? 'Separate print objects' : 'Mount face down'}</strong>
                </div>
                <p className="support">Use removable supports under the track.</p>
                {assemblyNotes([a]).map((note) => (
                  <p className="help" key={note}>
                    {note}
                  </p>
                ))}
                {issues
                  .filter((i) => i.id === sel)
                  .map((i, n) => (
                    <p key={n} className="warning">
                      <AlertTriangle />
                      {i.msg}
                    </p>
                  ))}
              </div>
              <div className="inspector-foot">
                <button onClick={duplicate}>
                  <Copy />
                  Duplicate
                </button>
                <button aria-label="Delete element" onClick={remove}>
                  <Trash2 />
                </button>
              </div>
            </>
          ) : (
            <p className="empty-selection">
              Choose a piece on the wall or add one from the library.
            </p>
          )}
        </aside>
      </main>
      <footer>
        <span>
          <i className={'status-dot ' + (issues.length ? 'amber' : '')} />
          {failure
            ? 'CAD unavailable'
            : ready
              ? 'Workspace ready'
              : Object.keys(errors).length
                ? 'Geometry needs attention'
                : project.pieces.length
                  ? 'Checking geometry'
                  : 'Empty wall'}
        </span>
        <i />
        <span>
          <Layers3 />
          {project.pieces.length} {project.pieces.length === 1 ? 'element' : 'elements'}
        </span>
        <button onClick={() => show('Layout checks')}>
          {issues.length ? <AlertTriangle /> : <Check />}
          {issues.length
            ? issues.length + (issues.length === 1 ? ' issue' : ' issues')
            : 'Layout checks'}
        </button>
        <span className="units">
          Units <strong>mm</strong>
        </span>
      </footer>
      {notice && (
        <div role="status" className="toast">
          {notice}
          <button onClick={() => notify('')} aria-label="Dismiss">
            <X />
          </button>
        </div>
      )}
      {modal && (
        <Dialog title={modal} close={() => show('')}>
          {modal === 'Project settings' ? (
            <div className="dialog-body">
              <label className="name-field">
                Project name
                <input
                  value={project.name}
                  onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
                />
              </label>
              <label className="name-field">
                Mounting system
                <select
                  className="connect-list"
                  value={
                    universalFeet(project.settings)
                      ? project.settings.directHooks
                        ? 'v6'
                        : project.settings.sideGrip
                          ? 'side'
                          : project.settings.inlineFeet
                            ? 'universal'
                            : 'raised'
                      : String(project.settings.skadis)
                  }
                  onChange={(e) => {
                    if (['v6', 'universal', 'side'].includes(e.target.value)) {
                      show(
                        e.target.value === 'v6'
                          ? 'Preview V6 direct hooks'
                          : e.target.value === 'side'
                            ? 'Preview wall-side clips'
                            : 'Preview universal feet',
                      )
                      return
                    }
                    const skadis = Number(e.target.value)
                    setProject((p) => ({
                      ...p,
                      settings: mountingSettings(p.settings, skadis, 0),
                    }))
                  }}
                >
                  <option value="v6">SKÅDIS · V6 direct hooks</option>
                  <option value="side">SKÅDIS · wall-side clips (trial)</option>
                  <option value="universal">SKÅDIS · compact universal feet</option>
                  {universalFeet(project.settings) && !project.settings.inlineFeet && (
                    <option value="raised">SKÅDIS · original raised feet</option>
                  )}
                  <option value={1}>SKÅDIS · legacy bracket</option>
                  <option value={0}>Magnets on steel</option>
                </select>
              </label>
              {[
                ...(project.settings.skadis
                  ? [
                      ['Panel layout', gridFields],
                      ['Printer', dimensions.slice(2)],
                    ]
                  : [['Wall & printer', dimensions]]),
                ['Plate packing', packingFields],
                ['Marble simulation', runFields],
                ...(project.settings.skadis
                  ? [
                      ['Board fit', boardFields],
                      ['Track profile', physical.slice(0, 4)],
                    ]
                  : [['Track & magnets', physical]]),
              ].map(([label, fields]) => (
                <section key={String(label)}>
                  <h3>{String(label)}</h3>
                  {label === 'Panel layout' && (
                    <p className="help">
                      Overall wall · {project.settings.wallW} × {project.settings.wallH} mm
                    </p>
                  )}
                  {(fields as Field[]).map((f) => (
                    <Numeric
                      key={f.key}
                      f={f}
                      value={project.settings[f.key]}
                      change={(v) =>
                        setProject((p) => {
                          const s = { ...p.settings, [f.key]: v }
                          return { ...p, settings: label === 'Panel layout' ? sizeGrid(s) : s }
                        })
                      }
                    />
                  ))}
                </section>
              ))}
              <button className="primary" onClick={() => show('')}>
                <Check />
                Done
              </button>
            </div>
          ) : [
              'Preview V6 direct hooks',
              'Preview universal feet',
              'Preview wall-side clips',
            ].includes(modal) ? (
            <FeetConversion
              direct={modal === 'Preview V6 direct hooks'}
              sideGrip={modal === 'Preview wall-side clips'}
              original={project}
              apply={replace}
              cancel={() => show('Project settings')}
            />
          ) : modal === 'Export for printing' ? (
            <div className="dialog-body">
              <p className="intro">Choose the files for your slicer.</p>
              {(
                [
                  [
                    'piece',
                    'Selected element',
                    a
                      ? title + (g?.parts ? ' · printable components' : ' · single 3MF')
                      : 'Select a piece first',
                    Box,
                  ],
                  ...(universalFeet(project.settings)
                    ? ([
                        ['element', 'Element without mounts', 'Track and moving parts', Box],
                        [
                          'hardware',
                          'Mounts only',
                          project.settings.directHooks
                            ? 'Two one-piece hooks with integral support noses'
                            : project.settings.sideGrip
                              ? 'Bases, feet and top-release keepers'
                              : 'Bases, feet, clips and locking wedges',
                          Package,
                        ],
                      ] as const)
                    : []),
                  [
                    'parts',
                    'Individual designs',
                    'Separate printable designs, quantities and mounting list',
                    Package,
                  ],
                  [
                    'plates',
                    'Packed build plates',
                    'All copies arranged on printer-sized plates',
                    Grid2X2,
                  ],
                ] as const
              ).map(([v, name, desc, Icon]) => (
                <button
                  key={v}
                  className={'export-option ' + (out === v ? 'picked' : '')}
                  onClick={() => {
                    setOut(v)
                    setExportError('')
                  }}
                >
                  <Icon />
                  <span>
                    <strong>{name}</strong>
                    <small>{desc}</small>
                  </span>
                  <i>{out === v && <Check />}</i>
                </button>
              ))}
              <p className="help">
                Build volume{' '}
                {dimensions
                  .slice(2)
                  .map((f) => project.settings[f.key])
                  .join(' × ')}{' '}
                mm. Enable supports in your slicer.
              </p>
              {exportWarning && <p className="warning">{exportWarning}</p>}
              <button
                disabled={isSelectedExport(out) ? !g : !ready}
                className="primary wide"
                onClick={exportFile}
              >
                <Download />
                Download{' '}
                {out === 'hardware'
                  ? 'mounts'
                  : isSelectedExport(out)
                    ? g?.parts
                      ? 'element'
                      : '3MF'
                    : 'ZIP'}
              </button>
            </div>
          ) : modal === 'Layout checks' ? (
            <div className="dialog-body">
              {failure && <p className="warning">{failure}</p>}
              {issues.length ? (
                issues.map((i, n) => (
                  <button
                    className="issue"
                    key={n}
                    onClick={() => {
                      select(i.id)
                      show('')
                      setSide('inspector')
                    }}
                  >
                    <AlertTriangle />
                    <span>
                      <strong>
                        {catalog[project.pieces.find((p) => p.id === i.id)!.kind].name}
                      </strong>
                      {i.msg}
                    </span>
                  </button>
                ))
              ) : (
                <p>
                  {ready
                    ? 'All recorded connections align and the parts fit the wall and printer.'
                    : project.pieces.length
                      ? 'Checking element geometry…'
                      : 'Add an element to check the layout.'}
                </p>
              )}
            </div>
          ) : (
            <div className="dialog-body">
              <p>This replaces the current layout. Save a project file to keep a copy.</p>
              <div className="actions">
                <button
                  onClick={() =>
                    download(project.name + '.marbleworks.json', JSON.stringify(project, null, 2))
                  }
                >
                  <Save />
                  Save a copy
                </button>
                <button
                  className="primary"
                  onClick={() =>
                    replace(
                      modal === 'New blank wall'
                        ? blank()
                        : modal === 'Load V6 workshop'
                          ? directExample()
                          : modal === 'Load Switchyard race'
                            ? raceExample()
                            : modal === 'Load wall-side trial'
                              ? sideGripExample()
                              : modal === 'Load single-row run'
                                ? rowExample()
                                : modal === 'Load four-by-two wall'
                                  ? panelExample()
                                  : modal === 'Load feet workshop'
                                    ? feetExample()
                                    : modal === 'Load Loop and letters'
                                      ? stuntExample()
                                      : modal === 'Load Pegboard Grand Prix'
                                        ? pegRaceExample()
                                        : modal === 'Load Valley run'
                                          ? valleyExample()
                                          : example(),
                    )
                  }
                >
                  {modal === 'New blank wall' ? 'Create blank wall' : 'Load example'}
                </button>
              </div>
            </div>
          )}
        </Dialog>
      )}
    </div>
  )
}
export default App
