import { seededRandom } from './random'
import type { StateVector } from './stateVector'

// x[t,i] = 1 when stop i occupies position t. The depot has no variable.
export function tspQubo(matrix: number[][], stops: number[]) {
  const n = stops.length
  if (!n || n > 4) throw new RangeError('Expected 1 to 4 stops (16 qubits maximum)')
  const qubits = n*n
  const size = 1 << qubits
  const ids = [0, ...stops]
  // One violation costs more than any valid tour with nonnegative edges.
  const penalty = (n+1) * Math.max(...ids.flatMap(a => ids.map(b => matrix[a][b]))) + 1
  const energy = new Float64Array(size)
  const valid = new Map<number, number[]>()
  let optimum = Infinity
  for (let bits = 0; bits < size; bits++) {
    const visits = new Uint8Array(n)
    let cost = 0, violations = 0
    for (let t = 0; t < n; t++) {
      let occupants = 0
      for (let i = 0; i < n; i++) {
        if (!(bits & (1 << (t*n+i)))) continue
        visits[i]++
        occupants++
        const id = stops[i]
        if (t === 0) cost += matrix[0][id]
        if (t === n-1) cost += matrix[id][0]
        else for (let j = 0; j < n; j++)
          if (bits & (1 << ((t+1)*n+j))) cost += matrix[id][stops[j]]
      }
      violations += (occupants-1) ** 2
    }
    for (const count of visits) violations += (count-1) ** 2
    energy[bits] = cost + penalty * violations
    if (!violations) {
      const route = [0]
      for (let q = 0; q < qubits; q++) if (bits & (1 << q)) route.push(stops[q%n])
      valid.set(bits, [...route, 0])
      optimum = Math.min(optimum, cost)
    }
  }
  return { energy, penalty, valid, optimum, qubits }
}

export type Qubo = ReturnType<typeof tspQubo>
export type Sampling = { seed: number, shots: number }

export function expectation(state: StateVector, model: Qubo) {
  let value = 0
  for (let i = 0; i < model.energy.length; i++) value += state.probability(i) * model.energy[i]
  return value
}

// The optimum is used only to score probabilities. Only measured states compete.
export function measure(state: StateVector, model: Qubo, {seed, shots}: Sampling) {
  if (!Number.isInteger(shots) || shots < 1 || shots > 65536) throw new RangeError('Invalid shots')
  const random = seededRandom(seed)
  let validProbability = 0, optimalProbability = 0
  const bins = []
  for (const [bits, route] of model.valid) {
    const probability = state.probability(bits)
    const cost = model.energy[bits]
    validProbability += probability
    if (Math.abs(cost-model.optimum) <= 1e-12 * Math.max(1,model.optimum))
      optimalProbability += probability
    bins.push({ end: validProbability, route, cost })
  }
  // Invalid outcomes share the remaining interval of the unit distribution.
  let best = Infinity, hits = 0
  let route: number[] | null = null
  for (let i = 0; i < shots; i++) {
    const draw = random()
    const sample = bins.find(bin => draw < bin.end)
    if (!sample) continue
    hits++
    if (sample.cost < best) {
      best = sample.cost
      route = sample.route
    }
  }
  return { route, meta: { qubits: model.qubits, validProbability, optimalProbability, hits, shots } }
}
