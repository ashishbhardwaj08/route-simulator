import { distance, exactLimit, type Solver } from '../core/routes'
import { solve as nearest } from './nearest'

export const solve: Solver = (matrix, stops, { timeLimitMs = 1000 } = {}) => {
  if (stops.length > exactLimit) throw new RangeError('Maximum 15 stops')
  const deadline = performance.now() + timeLimitMs
  let timedOut = false
  let { route } = nearest(matrix, stops)
  let best = distance(matrix, route)
  const path = [0]
  const nodes = [0, ...stops]
  const order = nodes.map(from => stops.map((_,i) => i)
    .sort((a,b) => matrix[from][stops[a]] - matrix[from][stops[b]]))
  const seen = nodes.map(() => new Float64Array(1 << stops.length).fill(Infinity))

  function search(index: number, mask: number, cost: number) {
    if (performance.now() >= deadline) {
      timedOut = true
      return
    }
    const from = nodes[index]
    if (!mask) {
      if (cost + matrix[from][0] < best) {
        best = cost + matrix[from][0]
        route = [...path, 0]
      }
      return
    }
    // A cheaper prefix with the same endpoint has identical choices left.
    if (cost >= seen[index][mask]) return
    seen[index][mask] = cost
    // Each remaining vertex needs one outgoing edge, even on asymmetric roads.
    let bound = cost
    for (let i = 0; i < nodes.length; i++) {
      if (i !== index && (!i || !(mask & (1 << (i-1))))) continue
      const row = matrix[nodes[i]]
      let cheapest = i === index ? Infinity : row[0]
      for (const j of order[i]) {
        if (j+1 !== i && (mask & (1 << j))) {
          cheapest = Math.min(cheapest, row[stops[j]])
          break
        }
      }
      bound += cheapest
    }
    if (bound >= best) return
    for (const j of order[index]) {
      if (!(mask & (1 << j))) continue
      path.push(stops[j])
      search(j+1, mask ^ (1 << j), cost + matrix[from][stops[j]])
      path.pop()
      if (timedOut) return
    }
  }
  search(0, (1 << stops.length) - 1, 0)
  return { route, meta: { timedOut } }
}
