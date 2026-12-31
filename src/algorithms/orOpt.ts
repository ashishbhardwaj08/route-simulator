import type { Solver } from '../core/routes'
import { solve as greedy } from './nearest'

// Move a chain of 1–3 stops without reversing it. Only three edges change.
export const solve: Solver = (matrix, stops, { progress } = {}) => {
  const { route } = greedy(matrix, stops)
  let moves = 0
  progress?.(0, route)
  while (true) {
    let best = -1e-10
    let move: { from: number, size: number, to: number } | undefined
    for (let i = 1; i <= stops.length; i++) {
      for (let size = 1; size <= 3 && i + size <= route.length - 1; size++) {
        const a = route[i-1], b = route[i], c = route[i+size-1], d = route[i+size]
        const removal = matrix[a][d] - matrix[a][b] - matrix[c][d]
        for (let k = 1; k < route.length; k++) {
          if (k >= i && k <= i + size) continue
          const x = route[k-1], y = route[k]
          const delta = removal + matrix[x][b] + matrix[c][y] - matrix[x][y]
          if (delta < best) {
            best = delta
            move = { from: i, size, to: k < i ? k : k - size }
          }
        }
      }
    }
    if (!move) return { route, meta: { moves } }
    const chain = route.splice(move.from, move.size)
    route.splice(move.to, 0, ...chain)
    moves++
    progress?.(moves, route)
  }
}
