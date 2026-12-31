import type { Point } from './city'
export const algorithms = ['Greedy Nearest Neighbour', '2-Opt', 'Or-Opt', 'Clarke-Wright Savings', 'Simulated Annealing', 'Genetic Algorithm', 'Ant Colony', 'Branch and Bound', 'Held-Karp'] as const
export type Algorithm = typeof algorithms[number]
export const exactLimit = 15
export type Solver = (matrix: number[][], stops: number[], options?: { seed?: number, timeLimitMs?: number, progress?: (step: number, route: number[]) => void }) =>
  { route: number[], meta: { moves?: number, timedOut?: boolean } }
export type Request = { matrix: number[][], selected: Algorithm[], seed?: number, timeLimitMs?: number,
  nodes?: Point[], vehicles?: number, maxLength?: number }
export type Trip = { route: number[], distance: number, overLimit: boolean }
export type Sample = { step: number, distance: number }
export type Result = ReturnType<Solver> & {
  name: Algorithm, trips: Trip[], history: Sample[], maxLength?: number, feasible: boolean, distance: number, runtime: number, gap?: number
}

export function distance(matrix: number[][], route: number[]) {
  let total = 0
  for (let i = 1; i < route.length; i++) total += matrix[route[i-1]][route[i]]
  return total
}
