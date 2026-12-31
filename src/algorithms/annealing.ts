import { distance, type Solver } from '../core/routes'
import { seededRandom } from '../core/random'
import { solve as nearest } from './nearest'

export const solve: Solver = (matrix, stops, { seed = 0, progress } = {}) => {
  const random = seededRandom(seed)
  let { route } = nearest(matrix, stops)
  let cost = distance(matrix, route)
  let best = route
  let minimum = cost
  let temperature = cost / route.length || 1
  // Cooling gradually reduces the chance of accepting a worse swap.
  for (let step = 0; step < 5000 && stops.length > 1; step++, temperature *= 0.998) {
    if (step % 50 === 0) progress?.(step, best)
    const next = route.slice()
    const i = 1 + Math.floor(random() * stops.length)
    const j = 1 + Math.floor(random() * stops.length)
    if (i === j) continue
    ;[next[i], next[j]] = [next[j], next[i]]
    const candidate = distance(matrix, next)
    if (candidate <= cost || random() < Math.exp((cost - candidate) / temperature)) {
      route = next
      cost = candidate
      if (cost < minimum) {
        best = route
        minimum = cost
      }
    }
  }
  if (stops.length > 1) progress?.(5000, best)
  return { route: best, meta: {} }
}
