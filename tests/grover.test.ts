import { expect, test } from 'vitest'
import { solve, decode } from '../src/algorithms/grover'

test('route numbers cover 7! permutations and search returns a sampled permutation', () => {
  const stops = [1,2,3,4,5,6,7]
  const routes = new Set(Array.from({length:5040},(_,i) => decode(i,stops).join()))
  expect(routes.size).toBe(5040)
  const matrix = Array.from({length:8},(_,i) => Array.from({length:8},(_,j) => (j-i+8)%8))
  const result = solve(matrix,stops,{seed:7})
  expect(routes.has(result.route.join())).toBe(true)
  expect(result).toEqual(solve(matrix,stops,{seed:7}))
  expect(result.meta.queries).toBeGreaterThan(0)
  expect(() => solve(matrix,[...stops,8],{seed:7})).toThrow(/7 stops/)
})
