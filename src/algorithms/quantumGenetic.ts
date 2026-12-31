import { seededRandom } from '../core/random'
import { distance } from '../core/routes'

// Quantum-inspired genetic heuristic. Each probability angle controls one bit
// of a random sort key. Sorting the keys always produces a permutation.
export function solve(matrix: number[][], stops: number[], {seed}: {seed:number}) {
  const random = seededRandom(seed)
  const angles = new Float64Array(stops.length*12).fill(Math.PI/4)
  let elite = new Uint8Array(angles.length)
  let best = Infinity
  let route: number[] = []
  const generations = 60, population = 24
  for (let generation = 0; generation < generations; generation++) {
    const probabilities = angles.map(angle => Math.sin(angle)**2)
    for (let k = 0; k < population; k++) {
      const bits = new Uint8Array(angles.length)
      const keys = stops.map((id,i) => {
        let key = 0
        for (let b = 12*i; b < 12*i+12; b++) {
          bits[b] = Number(random() < probabilities[b])
          key = 2*key + bits[b]
        }
        return { id, key }
      })
      const candidate = [0, ...keys.sort((a,b) => a.key-b.key).map(x => x.id), 0]
      const cost = distance(matrix,candidate)
      if (cost < best) {
        elite = bits
        best = cost
        route = candidate
      }
    }
    // Rotate toward the elite bit string while retaining mutation probability.
    for (let i = 0; i < angles.length; i++)
      angles[i] = Math.max(0.08, Math.min(Math.PI/2-0.08, angles[i] + (elite[i] ? 0.03 : -0.03)))
  }
  return { route, meta: { generations, population } }
}
