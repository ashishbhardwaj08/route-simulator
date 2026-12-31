import { exactLimit, type Solver } from '../core/routes'

export const solve: Solver = (matrix, stops) => {
  const n = stops.length
  if (n > exactLimit) throw new RangeError('Held-Karp supports at most 15 stops')
  if (!n) return { route: [0, 0], meta: {} }

  // Each bit marks a visited stop. Store the cheapest path for each subset and last stop.
  const full = (1 << n) - 1
  const cost = new Float64Array((full + 1) * n).fill(Infinity)
  const parent = new Int8Array(cost.length).fill(-1)
  for (let i = 0; i < n; i++) cost[(1 << i) * n + i] = matrix[0][stops[i]]
  for (let mask = 1; mask <= full; mask++) {
    for (let i = 0; i < n; i++) {
      if (!(mask & (1 << i))) continue
      const index = mask * n + i
      const previous = mask ^ (1 << i)
      for (let j = 0; j < n; j++) {
        if (!(previous & (1 << j))) continue
        const candidate = cost[previous * n + j] + matrix[stops[j]][stops[i]]
        if (candidate < cost[index]) {
          cost[index] = candidate
          parent[index] = j
        }
      }
    }
  }
  // Include the trip home before tracing the winning path backwards.
  const total = stops.map((stop, i) => cost[full * n + i] + matrix[stop][0])
  let last = total.indexOf(Math.min(...total))
  let mask = full
  const route = [0]
  while (mask) {
    route.push(stops[last])
    const next = parent[mask * n + last]
    mask ^= 1 << last
    last = next
  }
  route.push(0)
  return { route: route.reverse(), meta: {} }
}
