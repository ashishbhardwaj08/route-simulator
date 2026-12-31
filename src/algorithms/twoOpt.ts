import { type Solver } from '../core/routes'
import { solve as greedy } from './nearest'

// Reverse a segment. Count every reversed edge because traffic is directional.
export const solve: Solver = (matrix, stops, { progress } = {}) => {
  const { route } = greedy(matrix, stops)
  let moves = 0
  progress?.(0, route)
  while (true) {
    let best = -1e-10
    let start = 0, end = 0
    for (let i = 1; i < stops.length; i++) {
      const a = route[i-1], b = route[i]
      let internal = 0
      for (let j = i + 1; j <= stops.length; j++) {
        const p = route[j-1], c = route[j], d = route[j+1]
        internal += matrix[c][p] - matrix[p][c]
        const delta = internal + matrix[a][c] + matrix[b][d] - matrix[a][b] - matrix[c][d]
        if (delta < best) {
          best = delta
          start = i
          end = j
        }
      }
    }
    if (!start) return { route, meta: { moves } }
    route.splice(start, end-start+1, ...route.slice(start, end+1).reverse())
    moves++
    progress?.(moves, route)
  }
}
