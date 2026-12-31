import { distance, type Request, type Result, type Algorithm, type Solver, type Sample } from '../core/routes'
import { solve as nearest } from '../algorithms/nearest'
import { solve as twoOpt } from '../algorithms/twoOpt'
import { solve as orOpt } from '../algorithms/orOpt'
import { solve as savings } from '../algorithms/savings'
import { solve as annealing } from '../algorithms/annealing'
import { solve as genetic } from '../algorithms/genetic'
import { solve as colony } from '../algorithms/colony'
import { solve as branchBound } from '../algorithms/branchBound'
import { solve as heldKarp } from '../algorithms/heldKarp'

const solvers: Record<Algorithm, Solver> = {
  'Greedy Nearest Neighbour': nearest, '2-Opt': twoOpt, 'Or-Opt': orOpt, 'Clarke-Wright Savings': savings,
  'Simulated Annealing': annealing,
  'Genetic Algorithm': genetic,
  'Ant Colony': colony,
  'Branch and Bound': branchBound,
  'Held-Karp': heldKarp,
}

// Sweep around the depot and divide the angular order into balanced sectors.
export function sweep({ matrix, nodes, vehicles = 1, maxLength }: Request) {
  const stops = matrix.slice(1).map((_, i) => i + 1)
  if (vehicles === 1) return [stops]
  if (!nodes || nodes.length !== matrix.length || !Number.isInteger(vehicles) ||
      vehicles < 1 || vehicles > stops.length) throw new RangeError('Invalid fleet or coordinates')
  const angles = nodes.map(p => Math.atan2(p.y - nodes[0].y, p.x - nodes[0].x))
  stops.sort((a,b) => angles[a] - angles[b])
  const split = (ids: number[]) => Array.from({ length: vehicles }, (_,i) =>
    ids.slice(Math.floor(i*stops.length/vehicles), Math.floor((i+1)*stops.length/vehicles)))
  let groups = split(stops)
  if (maxLength === undefined) return groups
  // Try different starting angles using cheap greedy tours to estimate excess.
  // All algorithms then solve the same partition for a fair comparison.
  let best = Infinity
  for (let i = 0; i < stops.length; i++) {
    const candidate = split([...stops.slice(i), ...stops.slice(0,i)])
    const excess = candidate.reduce((sum, group) =>
      sum + Math.max(0, distance(matrix, nearest(matrix, group).route) - maxLength), 0)
    if (excess < best) {
      groups = candidate
      best = excess
      if (!best) break
    }
  }
  return groups
}

export function run(request: Request) {
  const { matrix, selected, seed, timeLimitMs, maxLength } = request
  if (maxLength !== undefined && (!Number.isFinite(maxLength) || maxLength < 0))
    throw new RangeError('Invalid maximum length')
  const groups = sweep(request)
  const results: Result[] = selected.map(name => {
    const start = performance.now()
    const meta: Result['meta'] = {}
    const traces: Sample[][] = []
    const trips = groups.map(stops => {
      const trace: Sample[] = []
      const progress = (step: number, route: number[]) =>
        trace.push({ step, distance: distance(matrix, route) })
      const solution = solvers[name](matrix, stops, { seed, timeLimitMs, progress })
      if (solution.meta.moves !== undefined) meta.moves = (meta.moves ?? 0) + solution.meta.moves
      if (solution.meta.timedOut !== undefined) meta.timedOut ||= solution.meta.timedOut
      const length = distance(matrix, solution.route)
      traces.push(trace)
      return { route: solution.route, distance: length, overLimit: maxLength !== undefined && length > maxLength }
    })
    const runtime = performance.now() - start
    // Align iterations across vehicles, retaining the final value of finished tours.
    const history: Sample[] = []
    const steps = [...new Set(traces.flatMap(trace => trace.map(p => p.step)))].sort((a,b) => a-b)
    const current = trips.map(t => t.distance)
    const cursor = trips.map(() => 0)
    for (const step of steps) {
      traces.forEach((trace,i) => {
        if (trace[cursor[i]]?.step === step) current[i] = trace[cursor[i]++].distance
      })
      history.push({ step, distance: current.reduce((a,b) => a+b, 0) })
    }
    const route = [0, ...trips.flatMap(t => t.route.slice(1))]
    return { name, route, meta, trips, runtime, history, maxLength,
      feasible: trips.every(t => !t.overLimit),
      distance: trips.reduce((sum,t) => sum + t.distance, 0) }
  })
  const optimal = results.find(row => row.name === 'Held-Karp' ||
    (row.name === 'Branch and Bound' && !row.meta.timedOut))
  if (optimal) {
    for (const row of results) {
      row.gap = row.distance === optimal.distance ? 0 :
        100 * (row.distance - optimal.distance) / optimal.distance
    }
  }
  return results.sort((a, b) => Number(b.feasible) - Number(a.feasible) || a.distance - b.distance)
}
