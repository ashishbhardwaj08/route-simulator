import { seededRandom } from '../core/random'
import { distance } from '../core/routes'

// Factorial digits decode a route number without storing every permutation.
export function decode(rank: number, stops: number[]) {
  const remaining = stops.slice()
  const route = [0]
  while (remaining.length) {
    const i = rank % remaining.length
    rank = Math.floor(rank / remaining.length)
    route.push(remaining.splice(i,1)[0])
  }
  return [...route,0]
}

// Classical simulation of randomized Grover minimum finding in the route basis.
export function solve(matrix: number[][], stops: number[], {seed}: {seed:number}) {
  if (!stops.length || stops.length > 7) throw new RangeError('Expected 1 to 7 stops')
  const random = seededRandom(seed)
  const count = stops.reduce((a,_,i) => a*(i+1),1)
  const costs = Float64Array.from({length:count}, (_,i) => distance(matrix,decode(i,stops)))
  const amplitudes = new Float64Array(count)
  let best = Math.floor(random()*count)
  let window = 1, queries = 0
  while (queries < 12*Math.sqrt(count)) {
    amplitudes.fill(1/Math.sqrt(count))
    const rounds = Math.floor(random()*window)
    for (let k = 0; k < rounds; k++) {
      // Mark cheaper routes with a minus sign, then reflect about the mean.
      let sum = 0
      for (let i = 0; i < count; i++) {
        if (costs[i] < costs[best]) amplitudes[i] *= -1
        sum += amplitudes[i]
      }
      for (let i = 0; i < count; i++) amplitudes[i] = 2*sum/count - amplitudes[i]
    }
    queries += rounds + 1
    let draw = random(), index = 0
    while (index < count-1 && (draw -= amplitudes[index]**2) > 0) index++
    if (costs[index] < costs[best]) {
      best = index
      window = 1
    } else window = Math.min(Math.sqrt(count), window * 1.4)
  }
  return { route: decode(best,stops), meta: { count, queries } }
}
