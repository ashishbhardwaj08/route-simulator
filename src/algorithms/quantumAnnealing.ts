import { seededRandom } from '../core/random'
import { tspQubo } from '../core/qubo'

// Classical path-integral Monte Carlo for a transverse-field QUBO.
// Periodic imaginary-time slices interact more strongly as the field falls.
export function solve(matrix: number[][], stops: number[], {seed}: {seed:number}) {
  const random = seededRandom(seed)
  const { qubits, energy, valid, penalty } = tspQubo(matrix,stops)
  const slices = 16, sweeps = 600, inverseTemperature = 32
  const beta = inverseTemperature/slices
  const replicas = Array.from({length:slices}, () => Math.floor(random()*energy.length))
  let route: number[] | null = null
  let best = Infinity, hits = 0
  for (let step = 0; step < sweeps; step++) {
    const field = 2 * 0.001 ** (step/(sweeps-1))
    const coupling = -0.5 * Math.log(Math.tanh(beta * field))
    for (let r = 0; r < slices; r++) {
      const left = replicas[(r+slices-1)%slices], right = replicas[(r+1)%slices]
      for (let j = 0; j < qubits; j++) {
        const bit = 1 << Math.floor(random()*qubits)
        const old = replicas[r], next = old ^ bit
        // Each aligned neighbor contributes +2K to the action of a flip.
        const alignment = ((left^old)&bit ? -1 : 1) + ((right^old)&bit ? -1 : 1)
        const delta = beta*(energy[next]-energy[old])/penalty + 2*coupling*alignment
        if (delta <= 0 || random() < Math.exp(-delta)) replicas[r] = next
      }
      const bits = replicas[r]
      const candidate = valid.get(bits)
      if (candidate) {
        hits++
        if (energy[bits] < best) {
          best = energy[bits]
          route = candidate
        }
      }
    }
  }
  return { route, meta: { hits, slices, sweeps } }
}
