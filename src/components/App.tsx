import { Quantum } from './Quantum'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Atom, BookOpen, ChartNoAxesColumn, ClipboardList, House, Layers, Map, Moon, Network, Play, Route, SlidersHorizontal, Sun, Timer, Trophy, X } from 'lucide-react'

import { generateCity, type CityOptions } from '../core/city'

import { seededRandom } from '../core/random'

const Charts = lazy(() => import('./Charts'))
type City = ReturnType<typeof generateCity>
const initial: CityOptions = { stops: 12, seed: Date.now() >>> 0, mode: 'Direct', metric: 'Euclidean', traffic: 0 }
import { algorithms, exactLimit, type Algorithm, type Result } from '../core/routes'
const tabs = [
  ['Results', ClipboardList, 'No results yet', 'Route comparisons will appear here after a simulation.'],
  ['Charts', ChartNoAxesColumn, 'No charts yet', 'Compare distance and runtime after a simulation.'],
  ['Quantum', Atom, 'Classical simulation', 'Fixed-depot experiments.'],
] as const

function Slider({ label, min, max, value, change, unit = '', step = 1 }: {
  label: string, min: number, max: number, value: number, change: (value: number) => void,
  unit?: string, step?: number
}) {
  return <label>{label}<span className="float-right text-(--accent)">{value}{unit}</span>
    <input aria-label={label} type="range" min={min} max={max} step={step} value={value}
      onChange={e => change(e.target.valueAsNumber)}/>
  </label>
}

type Fleet = { vehicles: number, limit: string }
const vehicleColors = ['var(--greedy)', 'var(--two)', 'var(--exact)', 'var(--or)', '#ed6475']

function Configuration({ invalidate, setCity, selected, toggle, count, setCount, ready, run, fleet, updateFleet, live, setLive }: {
  invalidate: () => void
  setCity: (city: City | null) => void
  selected: Algorithm[], toggle: (name: Algorithm) => void
  count: number, setCount: (v:number) => void, ready: boolean, run: (city?: City) => void
  fleet: Fleet, updateFleet: (fleet: Fleet) => void, live: boolean, setLive: (value: boolean) => void
}) {
  const [options, setOptions] = useState(initial)
  const { vehicles, limit } = fleet
  const tooLarge = count > vehicles * exactLimit
  const [seed, setSeed] = useState(String(initial.seed))
  const [random, setRandom] = useState(true)
  const [nextRandom] = useState(() => seededRandom(Date.now()))

  const valid = (limit === '' || (Number.isFinite(+limit) && +limit >= 0)) &&
    seed !== '' && Number.isInteger(+seed) && +seed >= 0 && +seed <= 4294967295
  const makeCity = (value: number) => generateCity({ ...options, stops: count, seed: value })
  const selection = selected.join(',')
  useEffect(() => {
    if (!live) return
    invalidate()
    if (!valid) return
    const timer = window.setTimeout(() => {
      const next = makeCity(Number(seed))
      if (selection) run(next)
      else setCity(next)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [live, options, count, seed, vehicles, limit, selection, valid])

  return <aside className="panel flex flex-col">
    <h2><SlidersHorizontal/> Configuration</h2>
    <form className="p-5 grid gap-3" onSubmit={event => {
      event.preventDefault()
      const actualSeed = random ? Math.floor(nextRandom() * 2 ** 32) : Number(seed)
      setSeed(String(actualSeed))
      if (!live) setCity(makeCity(actualSeed))
      else if (actualSeed === Number(seed)) setOptions({ ...options })
    }}>
      <Slider label="Stops" min={2} max={100} value={count}
        change={n => { setCount(n); if (n < vehicles) updateFleet({ ...fleet, vehicles:n }) }}/>
      <Slider label="Vehicles" min={1} max={Math.min(count,5)} value={vehicles} change={vehicles => updateFleet({ ...fleet, vehicles })}/>
      <label>Max route length per vehicle
        <input type="number" min="0" step="any" placeholder="No limit" value={limit}
          onChange={e => updateFleet({ ...fleet, limit: e.target.value })}/>
      </label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={live}
        onChange={e => setLive(e.target.checked)}/>Real-time Recalc</label>
      <div className="flex justify-between">
        <label htmlFor="seed">Seed</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={random}
          onChange={e => setRandom(e.target.checked)}/>Random</label>
      </div>
      <input id="seed" type="number" required min={0} max={4294967295} disabled={random}
        value={seed} onChange={e => setSeed(e.target.value)}/>
      <label>Distance metric<select disabled={options.mode === 'Road Grid'} value={options.metric}
        onChange={e => setOptions({ ...options, metric: e.target.value as CityOptions['metric'] })}>
        <option>Euclidean</option><option>Manhattan</option>
      </select></label>
      <label>Route mode<select value={options.mode}
        onChange={e => setOptions({ ...options, mode: e.target.value as CityOptions['mode'] })}>
        <option>Direct</option><option>Road Grid</option>
      </select></label>
      <Slider label="Traffic variability" min={0} max={100} unit="%" value={options.traffic}
        change={traffic => setOptions({ ...options, traffic })}/>
      <div className="flex gap-2">
        <button className="grow rounded-lg bg-blue-600 text-white py-3">Generate City</button>
        <button type="button" className="rounded-lg border px-3" onClick={() => { setLive(false); setCity(null) }}>Clear</button>
      </div>
    </form>
    <div className="border-t p-5 grid gap-4">
      <h3>Algorithms</h3>
      {algorithms.map(name => <label key={name} className="flex items-center gap-3">
        <input type="checkbox" disabled={(name === 'Held-Karp' || name === 'Branch and Bound') && tooLarge} checked={selected.includes(name)} onChange={() => toggle(name)}/>{name}
      </label>)}
      {tooLarge && <p className="muted text-xs">Held-Karp and Branch and Bound support up to 15 stops per vehicle.</p>}
    </div>
    <div className="p-5 mt-auto"><button onClick={() => run()} disabled={!valid || !ready || !selected.length} className="run"><Play size={16} fill="currentColor"/>Run simulation</button></div>
  </aside>
}

const colors: Record<Algorithm, string> = {
  'Greedy Nearest Neighbour': 'var(--greedy)', '2-Opt': 'var(--two)',
  'Or-Opt': 'var(--or)', 'Clarke-Wright Savings': '#ef6580',
  'Simulated Annealing': '#16b8c7',
  'Genetic Algorithm': '#9678ea',
  'Ant Colony': '#ae8721',
  'Branch and Bound': '#ce7040',
  'Held-Karp': 'var(--exact)',
}

function Workspace({ city, selected, results, visible }: {
  city: City | null, selected: Algorithm[], results: Result[], visible: Algorithm[]
}) {
  const shown = results.filter(row => visible.includes(row.name))
  const fleet = shown[0]?.trips.length > 1
  const roads = city?.roads
  const segments = (edges: [number, number][]) => edges.map(([a,b]) => {
    const p = roads!.points[a]
    const q = roads!.points[b]
    return 'M' + p.x + ' ' + p.y + 'L' + q.x + ' ' + q.y
  }).join(' ')
  const path = (city: City, route: number[]) => {
    const points = roads
      ? route.slice(1).flatMap((id,i) => roads.paths[route[i]][id])
      : route.map(id => city.nodes[id])
    return points.map(({x,y},i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ')
  }
  const cards = [
    ['Best feasible total', Trophy, results.find(r => r.feasible)?.distance.toFixed(2) ?? '—', '#f6b94c'],
    ['Fastest compute', Timer, results.length ? Math.min(...results.map(r => r.runtime)).toFixed(2) + ' ms' : '—', '#39d4ad'],
    ['Active nodes', Network, city?.matrix.length ?? 0, '#619cff'],
    ['Algorithms selected', Layers, selected.length, '#aa8bfd'],
  ] as const
  return <section className="workspace flex flex-col gap-4 min-w-0">
    <div className="panel flex flex-col grow">
      <h2><Map/>Route canvas <span className="badge ml-auto">{city ? 'Seed ' + city.options.seed : 'Empty'}</span></h2>
      <div className={city?.options.mode === 'Road Grid' ? 'canvas roads grow' : 'canvas grow'}
        role="img" aria-label={city ? 'Depot 0 and ' + city.options.stops + ' stops' : 'Empty city'}>
        {city && <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {roads && <>
            <path d={segments(roads.streets)} stroke="var(--dots)" strokeWidth={0.32}/>
            <path d={segments(roads.blocked)} stroke="#e86565" strokeDasharray="0.6 0.6" strokeWidth={0.26}/>
          </>}
          {/* Wider strokes underneath keep shared edges visible. */}
          {shown.flatMap(({name, trips}, i) => trips.map(({route}, v) =>
            <path key={name+v} d={path(city, route)} className="tour" fill="none"
              stroke={fleet ? vehicleColors[v] : colors[name]} vectorEffect="non-scaling-stroke"
              strokeLinejoin="round" strokeWidth={3 + 3 * (shown.length - i - 1)}/>))}
        </svg>}
        {city?.nodes.map(({x,y},i) => <span key={i} className={i === 0 ? 'depot' : ''}
          style={{left:x+'%',top:y+'%'}}>{i === 0 && <House size={16}/>}</span>)}
      </div>
      <div className="legend flex items-center gap-5 px-5 py-3 text-xs border-t muted">
        <span>Depot (0)</span><span>Stop</span>{roads && <b className="text-red-400">Dashed red roads are blocked</b>}
        {fleet && shown[0].trips.map((trip,v) => <b key={v} style={{color:vehicleColors[v]}}>
          Vehicle {v+1} ? {trip.distance.toFixed(2)}{trip.overLimit && ' (over limit)'}</b>)}
        {shown.map(({name}) => <b key={name} style={{color: colors[name]}}>{name}</b>)}
      </div>
    </div>
    <div className="cards grid grid-cols-2 gap-3">
      {cards.map(([name,Icon,value,color]) => <article key={name} className="panel p-4">
        <Icon size={19} color={color}/><div className="muted text-xs my-2">{name}</div>
        <strong className="text-2xl">{value}</strong>
      </article>)}
    </div>
  </section>
}

function Insights({ city, results, visible, toggle }: {
  city: City | null
  results: Result[], visible: Algorithm[], toggle: (name: Algorithm) => void
}) {
  const fleet = results[0]?.trips.length > 1
  const max = results[0]?.maxLength
  const [choice,setChoice] = useState('')
  const [active,setActive] = useState(0)
  const [,Icon,title,description] = tabs[active]
  return <aside className="panel">
    <div className="tabs flex border-b" role="tablist" aria-label="Simulation insights">
      {tabs.map(([name],i) => <button key={name} role="tab" aria-selected={active===i}
        onClick={()=>setActive(i)}>{name}</button>)}
    </div>
    {active !== 2 && max !== undefined && <p className="px-4 pt-4 text-sm" role="status">
      {results.some(r => r.feasible) ? 'Limit met by ' + results.filter(r => r.feasible).length + ' of ' + results.length + ' algorithms.'
        : results.some(r => r.gap === 0 && !r.feasible && (r.name === 'Held-Karp' || r.name === 'Branch and Bound' && !r.meta.timedOut))
          ? 'Limit cannot be met for this sweep split.' : 'No route set found within the limit.'}
      {' '}Maximum {max} per vehicle.</p>}
    <div hidden={active !== 2}><Quantum city={city}/></div>
    {active === 2 ? null : active === 1 && results.length ? <Suspense fallback={<p className="p-4">Loading charts?</p>}><Charts results={results} choice={choice} setChoice={setChoice}/></Suspense> :
      active === 0 && results.length ? <div role="tabpanel" className="p-2">
      <table>
        <caption className="muted py-4">{fleet ? 'Select an algorithm to see its vehicles.' : 'Check routes to compare them on the map.'}</caption>
        <thead><tr><th>Algorithm</th><th>Distance</th><th>ms</th>
          {results[0].gap !== undefined && <th>Gap</th>}</tr></thead>
        <tbody>{results.map(row => <tr key={row.name}>
          <td><label style={{color: colors[row.name]}}>
            <input type={fleet ? "radio" : "checkbox"} aria-label={'Show ' + row.name} checked={visible.includes(row.name)}
              onChange={() => toggle(row.name)}/>{row.name}{row.meta.timedOut && ' (time limit, best found)'}
          </label>
          {max !== undefined && <div className="mt-1 text-xs">
            {row.feasible ? 'Within limit' : row.trips.map((trip,v) => trip.overLimit &&
              <div className="text-red-400" key={v}>V{v+1} over by {(trip.distance - max).toFixed(2)}</div>)}
          </div>}</td>
          <td>{row.distance.toFixed(2)}</td><td>{row.runtime.toFixed(2)}</td>
          {row.gap !== undefined && <td>{row.gap.toFixed(2)}%</td>}
        </tr>)}</tbody>
      </table>
    </div> : <div role="tabpanel" className="text-center px-6 py-16">
      <Icon className="empty mx-auto mb-5"/>
      <h3>{title}</h3><p className="muted mt-2 leading-6 max-w-56 mx-auto">{description}</p>
    </div>}
  </aside>
}

export default function App() {
  const [light,setLight] = useState(false)
  const [city, setCity] = useState<City | null>(() => generateCity(initial))
  const [count, setCount] = useState(initial.stops)
  const [fleet,setFleet] = useState<Fleet>({vehicles:1, limit:''})
  const [live,setLive] = useState(false)
  const [enabled, setEnabled] = useState<Algorithm[]>([...algorithms])
  const selected = enabled.filter(name => (name !== 'Held-Karp' && name !== 'Branch and Bound') || count <= exactLimit * fleet.vehicles)
  const [results, setResults] = useState<Result[]>([])
  const [visible, setVisible] = useState<Algorithm[]>([])
  const [status, setStatus] = useState('Idle')
  const preferred = useRef<Algorithm | null>(null)
  const worker = useRef<Worker | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])

  function reset(next: City | null) {
    worker.current?.terminate()
    worker.current = null
    setCity(next)
    setResults([])
    setVisible([])
    setStatus('Idle')
  }

  function run(next = city) {
    if (!next) return
    reset(next)
    setStatus('Running')
    const job = new Worker(new URL('../worker/simulation.ts', import.meta.url), { type: 'module' })
    worker.current = job
    job.onmessage = ({ data }: MessageEvent<Result[]>) => {
      if (worker.current !== job) return
      setResults(data)
      const previous = preferred.current
      setVisible(live && previous && data.some(r => r.name === previous)
        ? [previous] : data.slice(0, 1).map(row => row.name))
      setStatus(data.some(r => r.feasible) ? 'Complete' : 'Limit unmet')
      job.terminate()
    }
    job.onerror = () => {
      if (worker.current === job) setStatus('Simulation failed')
      job.terminate()
    }
    job.postMessage({ matrix: next.matrix, nodes: next.nodes, selected, seed: next.options.seed,
      vehicles: fleet.vehicles, maxLength: fleet.limit === '' ? undefined : Number(fleet.limit) })
  }
  const learn = useRef<HTMLDialogElement>(null)
  return <div className={light ? 'app light' : 'app'}>
    <header className="flex items-center gap-3 border-b">
      <Route className="logo"/>
      <h1 className="font-semibold tracking-tight">Route Optimization Simulator</h1>
      <span role="status" className="muted">{status}</span>
      <button className="ml-auto" onClick={()=>learn.current?.showModal()}><BookOpen size={17}/>Learn</button>
      <button aria-label="Toggle theme" onClick={()=>setLight(!light)}>{light ? <Moon size={18}/> : <Sun size={18}/>}</button>
    </header>
    <main>
      <Configuration invalidate={() => reset(city)} fleet={fleet} live={live} setLive={setLive}
        updateFleet={next => { setFleet(next); reset(city) }} setCity={reset} selected={selected}
        toggle={name => setEnabled(enabled.includes(name) ? enabled.filter(x => x !== name) : [...enabled, name])}
        count={count} setCount={setCount} ready={city?.options.stops === count && status !== 'Running'} run={run}/>
      <Workspace city={city} selected={selected} results={results} visible={visible}/>
      <Insights city={city} results={results} visible={visible}
        toggle={name => {
          preferred.current = fleet.vehicles > 1 ? name : null
          setVisible(prev => fleet.vehicles > 1 ? [name] : prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name])
        }}/>
    </main>
    <dialog className="panel m-auto p-6 max-w-sm" ref={learn}>
      <button aria-label="Close" className="float-right" onClick={()=>learn.current?.close()}><X size={18}/></button>
      <h3>Generating a city</h3>
      <p className="mt-4 muted">Routes begin and end at depot 0 and visit each stop. Choose Generate City to apply settings. Uncheck Random to replay a seed. Road Grid uses Dijkstra to find the cheapest open streets between stops. Traffic adds a separate delay in each direction. The sweep groups stops by angle around the depot, balancing stop counts. With a limit, it tries different starting angles. Each vehicle must return within the limit. Gap compares totals with the proven optimum for this split. Real-time Recalc keeps the seed while you adjust settings. Branch and Bound stops after one second per vehicle and reports the best tour found.</p>
    </dialog>
  </div>
}
