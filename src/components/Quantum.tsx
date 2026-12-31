import { useEffect, useRef, useState } from 'react'
import { experiments, type Method } from '../core/experiments'
import type { simulate } from '../worker/quantum'
import type { generateCity } from '../core/city'

type City = ReturnType<typeof generateCity>
type Report = ReturnType<typeof simulate>

function probability(p: number) {
  return Number((100*p).toPrecision(5)) + '%'
}

function Statistics({ meta }: { meta: Report['meta'] }) {
  if ('validProbability' in meta) return <>
    <h3>Per-shot probabilities</h3>
    <p>Valid route <strong>{probability(meta.validProbability)}</strong></p>
    <p>Optimal route <strong>{probability(meta.optimalProbability)}</strong></p>
    <p className="muted text-xs">Exact state probabilities before sampling. Optimal includes all tied minima, out of all outcomes.</p>
    {'gamma' in meta && <p>Gamma {meta.gamma.toFixed(5)} · Beta {meta.beta.toFixed(5)}</p>}
    <p>Expected QUBO energy {meta.expectation.toFixed(2)}</p>
    <p>{meta.hits} valid samples out of {meta.shots}</p>
  </>
  if ('queries' in meta) return <p>{meta.count} route numbers · {meta.queries} threshold and sample checks</p>
  if ('slices' in meta) return <p>{meta.slices} slices · {meta.sweeps} sweeps · {meta.hits} valid visits</p>
  if ('walks' in meta) return <p>{meta.walks} sampled walks</p>
  return <p>{meta.generations} generations · {meta.population} tours per generation</p>
}

export function Quantum({ city }: { city: City | null }) {
  const [method,setMethod] = useState<Method>('QAOA')
  const [shots,setShots] = useState(4096)
  const [result,setResult] = useState<Report>()
  const [status,setStatus] = useState('')
  const worker = useRef<Worker | null>(null)
  const n = city?.options.stops ?? 0
  const spec = experiments[method]
  useEffect(() => {
    setResult(undefined)
    setStatus('')
    return () => {
      worker.current?.terminate()
      worker.current = null
    }
  }, [city, shots, method])

  function run() {
    if (!city) return
    const job = new Worker(new URL('../worker/quantumWorker.ts', import.meta.url), { type:'module' })
    worker.current = job
    setStatus('Simulating...')
    setResult(undefined)
    job.onmessage = ({data}: MessageEvent<Report>) => {
      if (worker.current !== job) return
      setResult(data)
      setStatus('')
      job.terminate()
    }
    job.onerror = () => {
      if (worker.current !== job) return
      setStatus('Simulation failed')
      job.terminate()
    }
    job.postMessage({ method, matrix: city.matrix, seed: city.options.seed, shots })
  }

  return <div role="tabpanel" className="grid gap-4 p-4 text-sm">
    <h3>{spec.inspired ? 'Quantum-inspired heuristic' : 'Classical simulation'}</h3>
    <label>Method<select value={method} onChange={e => setMethod(e.target.value as Method)}>
      {[false,true].map(inspired => <optgroup key={String(inspired)}
        label={inspired ? 'Quantum-inspired heuristics' : 'Classical simulations'}>
        {(Object.keys(experiments) as Method[]).filter(key => experiments[key].inspired === inspired)
          .map(key => <option key={key}>{key}</option>)}
      </optgroup>)}
    </select></label>
    <p className="muted">One fixed-depot tour through the generated city, independent of fleet settings and the classical comparison map.</p>
    <p>{spec.description}</p>
    {spec.limit === 4 && <p>Each stop has one bit per visit position. The QUBO penalizes missing or repeated stops and positions.</p>}
    {n > 0 && <b>{n} stops{spec.circuit && ' · ' + n*n + ' qubits required'}</b>}
    {(!n || n > spec.limit) ? <p className="text-(--accent)">Generate a city with up to {spec.limit} stops{spec.circuit && ' (16 qubits)'}.</p> : <>
      {spec.circuit && <label>Shots<select value={shots} onChange={e => setShots(Number(e.target.value))}>
        {[1,256,1024,4096,16384,65536].map(k => <option key={k}>{k}</option>)}
      </select></label>}
      <button className="run" disabled={status === 'Simulating...'} onClick={run}>Run {method}</button>
    </>}
    <div aria-live="polite">{status}
      {result && <div className="grid gap-3">
        <Statistics meta={result.meta}/>
        {result.route ? <p>Best sampled tour<br/>{result.route.join(' → ')}<br/>Distance {result.distance?.toFixed(2)}</p>
          : <strong className="text-red-400">No valid route sampled.</strong>}
        <p className="muted">{result.runtime.toFixed(2)} ms</p>
      </div>}
    </div>
  </div>
}
