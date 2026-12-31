import { distance, type Solver } from '../core/routes'
import { seededRandom } from '../core/random'
import { solve as nearest } from './nearest'

export const solve: Solver = (matrix, stops, { seed = 0, progress } = {}) => {
  const random = seededRandom(seed)
  const trails = matrix.map(row => row.map(() => 1))
  let { route } = nearest(matrix, stops)
  let best = distance(matrix, route)
  const scale = best || 1
  progress?.(0, route)
  for (let round = 0; round < 30; round++) {
    const ants = Array.from({ length: 12 }, () => {
      const remaining = stops.slice()
      const path = [0]
      while (remaining.length) {
        const from = path[path.length - 1]
        // Sample by directed pheromone strength and inverse squared cost.
        const weights = remaining.map(to =>
          trails[from][to] / Math.max(1e-9, matrix[from][to]) ** 2)
        let ticket = random() * weights.reduce((a,b) => a+b, 0)
        let i = 0
        while (i < weights.length - 1 && ticket >= weights[i]) ticket -= weights[i++]
        path.push(remaining.splice(i,1)[0])
      }
      path.push(0)
      return path
    })
    // Evaporate old trails, then reward shorter tours more strongly.
    for (const row of trails) for (let i = 0; i < row.length; i++) row[i] *= 0.8
    for (const path of ants) {
      const cost = distance(matrix, path)
      if (cost < best) {
        best = cost
        route = path
      }
      for (let i = 1; i < path.length; i++)
        trails[path[i-1]][path[i]] += scale / Math.max(cost, 1e-9)
    }
    progress?.(round + 1, route)
  }
  return { route, meta: {} }
}
