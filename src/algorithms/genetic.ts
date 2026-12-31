import { distance, type Solver } from '../core/routes'
import { seededRandom } from '../core/random'
import { solve as nearest } from './nearest'

// Keep [start,end) from parent A. Fill cyclically in parent B's order.
export function orderCrossover(a: number[], b: number[], start: number, end: number) {
  const child = a.slice()
  const kept = new Set(a.slice(start, end))
  let write = end
  for (let i = end; i < end + b.length; i++) {
    const id = b[i % b.length]
    if (!kept.has(id)) child[write++ % b.length] = id
  }
  return child
}

export const solve: Solver = (matrix, stops, { seed = 0, progress } = {}) => {
  const random = seededRandom(seed)
  const pick = (n: number) => Math.floor(random() * n)
  const score = (genes: number[]) => ({ genes, cost: distance(matrix, [0, ...genes, 0]) })
  let population = Array.from({ length: 32 }, () => {
    const genes = stops.slice()
    for (let i = genes.length - 1; i > 0; i--) {
      const j = pick(i + 1)
      ;[genes[i], genes[j]] = [genes[j], genes[i]]
    }
    return score(genes)
  })
  population[0] = score(nearest(matrix, stops).route.slice(1,-1))
  for (let generation = 0; generation < 60 && stops.length > 1; generation++) {
    population.sort((a,b) => a.cost - b.cost)
    progress?.(generation, [0, ...population[0].genes, 0])
    // Preserve two elites and breed from the top half with occasional mutations.
    const next = population.slice(0,2)
    while (next.length < population.length) {
      const i = pick(stops.length)
      const j = pick(stops.length)
      const child = orderCrossover(population[pick(16)].genes, population[pick(16)].genes,
        Math.min(i,j), Math.max(i,j) + 1)
      if (random() < 0.25) [child[i],child[j]] = [child[j],child[i]]
      next.push(score(child))
    }
    population = next
  }
  const best = population.reduce((a,b) => a.cost <= b.cost ? a : b)
  if (stops.length > 1) progress?.(60, [0, ...best.genes, 0])
  return { route: [0, ...best.genes, 0], meta: {} }
}
