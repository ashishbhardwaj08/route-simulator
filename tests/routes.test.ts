import { expect, test } from 'vitest'
import { algorithms } from '../src/core/routes'
import { seededRandom } from '../src/core/random'
import { run } from '../src/worker/runner'

function fixture(n: number) {
  const random = seededRandom(n)
  return Array.from({ length: n+1 }, (_, i) =>
    Array.from({ length: n+1 }, (_, j) => i === j ? 0 : 1 + Math.floor(random()*100)))
}

function brute(matrix: number[][], from: number, remaining: number[]): number {
  if (!remaining.length) return matrix[from][0]
  return Math.min(...remaining.map(next =>
    matrix[from][next] + brute(matrix, next, remaining.filter(x => x !== next))))
}

test.each([1,2,3,4,5,6,7,8,15])('valid tours and optimal bound for %i stops', n => {
  const matrix = fixture(n)
  const stops = matrix.slice(1).map((_,i) => i+1)
  const rows = run({ matrix, selected: [...algorithms] })
  const optimum = rows.find(r => r.name === 'Held-Karp')!.distance
  if (n <= 8) expect(optimum).toBe(brute(matrix, 0, stops))
  expect(rows).toHaveLength(algorithms.length)
  rows.forEach(({ route, distance, gap, runtime }, i) => {
    expect(route[0]).toBe(0)
    expect(route.at(-1)).toBe(0)
    expect(route.slice(1,-1).sort((a,b) => a-b)).toEqual(stops)
    expect(distance).toBe(route.slice(1).reduce((sum,id,k) => sum + matrix[route[k]][id], 0))
    expect(distance).toBeGreaterThanOrEqual(optimum)
    expect(distance).toBeGreaterThanOrEqual(rows[i-1]?.distance ?? 0)
    expect(gap).toBeCloseTo(100*(distance-optimum)/optimum)
    expect(runtime).toBeGreaterThanOrEqual(0)
  })
})

test('large runs exclude exact search and omit gaps', () => {
  expect(() => run({ matrix: fixture(16), selected: ['Held-Karp'] })).toThrow(/15/)
  const rows = run({ matrix: fixture(100), selected: algorithms.slice(0,3) })
  const greedy = rows.find(r => r.name === algorithms[0])!
  for (const row of rows) {
    expect(row.gap).toBeUndefined()
    expect(row.distance).toBeLessThanOrEqual(greedy.distance)
    expect(new Set(row.route).size).toBe(101)
    expect(row.route).toHaveLength(102)
  }
})

test('savings picks the better direction even when both merges cost extra', () => {
  const matrix = [[0,1,1],[1,0,9],[1,4,0]]
  expect(run({matrix, selected:['Clarke-Wright Savings']})[0].route).toEqual([0,2,1,0])
})

test('Simulated Annealing replays the city seed on directed costs', () => {
  const request = { matrix: fixture(12), selected: ['Simulated Annealing' as const], seed: 42 }
  expect(run(request)[0].route).toEqual(run(request)[0].route)
})

test('Genetic Algorithm replays the city seed on directed costs', () => {
  const request = { matrix: fixture(12), selected: ['Genetic Algorithm' as const], seed: 42 }
  expect(run(request)[0].route).toEqual(run(request)[0].route)
})

test('order crossover wraps around the preserved segment', async () => {
  const { orderCrossover } = await import('../src/algorithms/genetic')
  expect(orderCrossover([1,2,3,4,5], [5,4,3,2,1], 1,3)).toEqual([4,2,3,1,5])
})

test('Ant Colony replays the city seed on directed costs', () => {
  const request = { matrix: fixture(12), selected: ['Ant Colony' as const], seed: 42 }
  expect(run(request)[0].route).toEqual(run(request)[0].route)
})

test('branch and bound certifies small tours and keeps a feasible timeout result', () => {
  const selected = ['Branch and Bound' as const]
  const matrix = fixture(8)
  const [row] = run({ matrix, selected })
  expect(row.distance).toBe(brute(matrix,0,[1,2,3,4,5,6,7,8]))
  expect(row.gap).toBe(0)
  const [limited] = run({ matrix, selected, timeLimitMs: 0 })
  expect(limited.meta.timedOut).toBe(true)
  expect(limited.gap).toBeUndefined()
  expect(limited.route).toEqual(run({matrix, selected:['Greedy Nearest Neighbour']})[0].route)
  expect(() => run({ matrix: fixture(16), selected })).toThrow(/15/)
})
