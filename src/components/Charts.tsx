import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Algorithm, Result } from '../core/routes'

const labels: Record<Algorithm, string> = {
  'Greedy Nearest Neighbour': 'Nearest', '2-Opt': '2-Opt', 'Or-Opt': 'Or-Opt',
  'Clarke-Wright Savings': 'Savings', 'Simulated Annealing': 'Annealing',
  'Genetic Algorithm': 'Genetic', 'Ant Colony': 'Ant colony',
  'Branch and Bound': 'B&B', 'Held-Karp': 'Held-Karp',
}
const tooltip = { background: 'var(--surface)', borderColor: 'var(--line)', borderRadius: 8 }
const tick = { fill: 'var(--muted)', fontSize: 11 }

export default function Charts({ results, choice, setChoice }: {
  results: Result[], choice: string, setChoice: (name: string) => void
}) {
  const iterative = results.filter(r => r.history.length)
  const current = iterative.find(r => r.name === choice) ?? iterative[0]
  const rows = results.map(({ name, distance, runtime, feasible }) =>
    ({ label: labels[name] + (feasible ? '' : ' *'), distance, runtime }))
  return <div role="tabpanel" className="grid gap-5 p-3 min-w-0">
    {rows.some(row => row.label.endsWith('*')) && <p className="muted text-xs">* Exceeds the vehicle limit</p>}
    {(['distance','runtime'] as const).map(key => <section className="min-w-0" key={key}>
      <h3>{key === 'distance' ? 'Total distance' : 'Runtime (ms)'}</h3>
      <ResponsiveContainer width="100%" height={rows.length * 26 + 48}>
        <BarChart data={rows} layout="vertical" margin={{ right: 14, top: 10 }}>
          <CartesianGrid horizontal={false} stroke="var(--line)"/>
          <XAxis type="number" tick={tick} tickCount={4}/>
          <YAxis type="category" dataKey="label" width={76} tick={tick} interval={0}/>
          <Tooltip contentStyle={tooltip} cursor={{fill:'var(--line)'}} formatter={v => Number(v).toFixed(2)}/>
          <Bar dataKey={key} fill={key === 'distance' ? 'var(--greedy)' : 'var(--exact)'}
            radius={[0,4,4,0]} barSize={13} isAnimationActive={false}/>
        </BarChart>
      </ResponsiveContainer>
    </section>)}
    <section className="min-w-0">
      <h3>Convergence</h3>
      {current ? <>
        <select aria-label="Convergence algorithm" value={current.name} onChange={e => setChoice(e.target.value)}>
          {iterative.map(r => <option key={r.name}>{r.name}</option>)}
        </select>
        <p className="muted text-xs my-3">Best total distance by iteration across all vehicles</p>
        <ResponsiveContainer width="100%" height={190}>
          <LineChart data={current.history} margin={{ right:16, top:10 }}>
            <CartesianGrid stroke="var(--line)"/>
            <XAxis type="number" dataKey="step" domain={[0,'dataMax']} tickCount={4} allowDecimals={false} tick={tick}/>
            <YAxis width={50} domain={['auto','auto']} tick={tick} tickFormatter={v => Number(v).toFixed(1)}/>
            <Tooltip contentStyle={tooltip} formatter={v => Number(v).toFixed(2)}/>
            <Line type="stepAfter" dataKey="distance" stroke="var(--two)" strokeWidth={2}
              dot={current.history.length < 10} isAnimationActive={false}/>
          </LineChart>
        </ResponsiveContainer>
        {current.history.length === 1 && <p className="muted text-xs">No improving move found.</p>}
      </> : <p className="muted text-sm">Run an iterative algorithm to see its progress.</p>}
    </section>
  </div>
}
