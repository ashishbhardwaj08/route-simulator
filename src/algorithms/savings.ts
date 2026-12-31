import type { Solver } from '../core/routes'

export const solve: Solver = (matrix, stops) => {
  // Joining tail a to head b removes a → depot and depot → b.
  const links = stops.flatMap(a => stops.filter(b => b !== a).map(b => ({
    a, b, gain: matrix[a][0] + matrix[0][b] - matrix[a][b],
  }))).sort((x, y) => y.gain - x.gain)
  const chains = new Map(stops.map(id => [id, [id]]))
  for (const { a, b } of links) {
    const left = chains.get(a)!
    const right = chains.get(b)!
    if (left === right || left.at(-1) !== a || right[0] !== b) continue
    // Even negative savings are needed to finish a single tour.
    left.push(...right)
    for (const id of right) chains.set(id, left)
    if (left.length === stops.length) break
  }
  return { route: [0, ...(chains.get(stops[0]) ?? []), 0], meta: {} }
}
