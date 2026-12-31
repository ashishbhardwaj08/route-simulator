import { expect, test } from 'vitest'
import { solve } from '../src/algorithms/quantumAnnealing'

test('path-integral annealing tracks visits to valid states reproducibly', () => {
  const matrix = [[0,1,4],[2,0,1],[1,5,0]]
  const result = solve(matrix,[1,2],{seed:17})
  expect(result).toEqual(solve(matrix,[1,2],{seed:17}))
  expect(result.meta.hits).toBeGreaterThan(0)
  expect(result.meta.hits).toBeLessThanOrEqual(result.meta.slices*result.meta.sweeps)
  expect([[0,1,2,0],[0,2,1,0]]).toContainEqual(result.route)
})
