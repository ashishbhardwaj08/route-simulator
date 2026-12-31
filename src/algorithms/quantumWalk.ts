import { seededRandom } from '../core/random'
import { distance } from '../core/routes'
import { decode } from './grover'

// Quantum-inspired heuristic on a cycle of permutation ranks.
// A two-direction Hadamard coin mixes amplitudes before each cyclic shift.
export function solve(matrix: number[][], stops: number[], {seed}: {seed:number}) {
  if (!stops.length || stops.length > 7) throw new RangeError('Expected 1 to 7 stops')
  const random = seededRandom(seed)
  const count = stops.reduce((a,_,i) => a*(i+1),1)
  const costs = Float64Array.from({length:count}, (_,i) => distance(matrix,decode(i,stops)))
  let best = Math.floor(random()*count)
  const walks = 64
  for (let trial = 0; trial < walks; trial++) {
    let left = new Float64Array(count).fill(1/Math.sqrt(count))
    let right = new Float64Array(count)
    let l = new Float64Array(count), r = new Float64Array(count)
    const steps = 1 + Math.floor(random()*16)
    for (let step = 0; step < steps; step++) {
      for (let i = 0; i < count; i++) {
        const factor = costs[i] < costs[best] ? -Math.SQRT1_2 : Math.SQRT1_2
        l[(i+count-1)%count] = factor*(left[i]+right[i])
        r[(i+1)%count] = factor*(left[i]-right[i])
      }
      ;[left,right,l,r] = [l,r,left,right]
    }
    let draw = random()
    for (let i = 0; i < count; i++) {
      draw -= left[i]**2 + right[i]**2
      if (draw <= 0) {
        if (costs[i] < costs[best]) best = i
        break
      }
    }
  }
  return { route: decode(best,stops), meta: { walks } }
}
