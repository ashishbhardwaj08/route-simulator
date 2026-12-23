import { useRef, useState } from 'react'
import { Atom, BookOpen, ChartNoAxesColumn, ClipboardList, House, Layers, Map, Moon, Network, Play, Route, SlidersHorizontal, Sun, Timer, Trophy, X } from 'lucide-react'

const stops = [[14,30],[31,16],[54,24],[78,15],[88,40],[71,53],[80,79],[54,85],[33,70],[12,81],[23,49],[49,60]]
const algorithms = ['Nearest Neighbor', '2-Opt', 'Genetic Algorithm', 'Simulated Annealing']
const selected = algorithms.slice(0, 2)
const tabs = [
  ['Results', ClipboardList, 'No results yet', 'Route comparisons will appear here after a simulation.'],
  ['Charts', ChartNoAxesColumn, 'No charts yet', 'Compare distance and runtime after a simulation.'],
  ['Quantum', Atom, 'Classical simulation', 'Quantum-inspired heuristics will appear here.'],
] as const

function Configuration() {
  return <aside className="panel flex flex-col">
    <h2><SlidersHorizontal/> Configuration</h2>
    <div className="p-5 grid gap-5">
      <label>Node layout<select disabled><option>Random</option></select></label>
      <label>Stops <span className="float-right text-(--accent)">{stops.length}</span>
        <input type="range" min="2" max="30" value={stops.length} disabled/>
      </label>
      <label>Distance metric<select disabled><option>Euclidean</option></select></label>
      <label>Random seed<input disabled placeholder="Unassigned"/></label>
    </div>
    <div className="border-t p-5 grid gap-4">
      <h3>Algorithms</h3>
      {algorithms.map(name => <label key={name} className="flex items-center gap-3">
        <input type="checkbox" disabled checked={selected.includes(name)}/>{name}
      </label>)}
    </div>
    <div className="p-5 mt-auto"><button disabled className="run"><Play size={16} fill="currentColor"/>Run simulation</button></div>
  </aside>
}

function Workspace() {
  const cards = [
    ['Best route', Trophy, '—', '#f6b94c'],
    ['Fastest compute', Timer, '—', '#39d4ad'],
    ['Active nodes', Network, stops.length + 1, '#619cff'],
    ['Algorithms selected', Layers, selected.length, '#aa8bfd'],
  ] as const
  return <section className="workspace flex flex-col gap-4 min-w-0">
    <div className="panel flex flex-col grow">
      <h2><Map/>Route canvas <span className="badge ml-auto">Preview</span></h2>
      <div className="canvas grow" role="img" aria-label="Sample layout with depot 0 and 12 stops">
        {stops.map(([x,y],i) => <span key={i} style={{left:x+'%',top:y+'%'}}>{i+1}</span>)}
        <span className="depot" style={{left:'40%',top:'40%'}}><House size={16}/></span>
      </div>
      <div className="legend flex items-center gap-5 px-5 py-3 text-xs border-t muted">
        <span>Depot (0)</span><span>Stop</span>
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

function Insights() {
  const [active,setActive] = useState(0)
  const [,Icon,title,description] = tabs[active]
  return <aside className="panel">
    <div className="tabs flex border-b" role="tablist" aria-label="Simulation insights">
      {tabs.map(([name],i) => <button key={name} role="tab" aria-selected={active===i}
        onClick={()=>setActive(i)}>{name}</button>)}
    </div>
    <div role="tabpanel" className="text-center px-6 py-16">
      <Icon className="empty mx-auto mb-5"/>
      <h3>{title}</h3><p className="muted mt-2 leading-6 max-w-56 mx-auto">{description}</p>
    </div>
  </aside>
}

export default function App() {
  const [light,setLight] = useState(false)
  const learn = useRef<HTMLDialogElement>(null)
  return <div className={light ? 'app light' : 'app'}>
    <header className="flex items-center gap-3 border-b">
      <Route className="logo"/>
      <h1 className="font-semibold tracking-tight">Route Optimization Simulator</h1>
      <span role="status" className="muted">Idle</span>
      <button className="ml-auto" onClick={()=>learn.current?.showModal()}><BookOpen size={17}/>Learn</button>
      <button aria-label="Toggle theme" onClick={()=>setLight(!light)}>{light ? <Moon size={18}/> : <Sun size={18}/>}</button>
    </header>
    <main><Configuration/><Workspace/><Insights/></main>
    <dialog className="panel m-auto p-6 max-w-sm" ref={learn}>
      <button aria-label="Close" className="float-right" onClick={()=>learn.current?.close()}><X size={18}/></button>
      <h3>About this preview</h3>
      <p className="mt-4 muted">Routes begin and end at depot 0 and visit each numbered stop. The layout is illustrative. Configuration and simulation are disabled in this preview.</p>
    </dialog>
  </div>
}
