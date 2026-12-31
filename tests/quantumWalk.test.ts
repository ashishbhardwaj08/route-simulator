import { test, expect } from 'vitest'
import { solve } from '../src/algorithms/quantumWalk'

test('seeded coined walk samples permutation ranks', () => {
  const matrix = [[0,1,8],[9,0,2],[3,7,0]]
  const result = solve(matrix,[1,2],{seed:7})
  expect(result).toEqual(solve(matrix,[1,2],{seed:7}))
  expect([[0,1,2,0],[0,2,1,0]]).toContainEqual(result.route)
  expect(() => solve(matrix,Array(8).fill(1),{seed:7})).toThrow(/7 stops/)
})
