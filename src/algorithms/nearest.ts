import type { Solver } from '../core/routes'

// Follow the cheapest outgoing edge to an unvisited stop. Input order breaks ties.
export const solve: Solver = (matrix, stops) => {
  const remaining = [...stops]
  const route = [0]
  while (remaining.length) {
    const costs = matrix[route[route.length - 1]]
    let best = 0
    for (let i = 1; i < remaining.length; i++) {
      if (costs[remaining[i]] < costs[remaining[best]]) best = i
    }
    route.push(remaining.splice(best, 1)[0])
  }
  route.push(0)
  return { route, meta: {} }
}
