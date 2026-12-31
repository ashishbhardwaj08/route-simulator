import { test, expect } from 'vitest'
import { solve } from '../src/algorithms/quantumGenetic'

test('probability keys produce reproducible depot tours even with ties', () => {
  const matrix = Array.from({length:101},() => Array(101).fill(1))
  const stops = matrix.slice(1).map((_,i) => i+1)
  const result = solve(matrix,stops,{seed:23})
  expect(result).toEqual(solve(matrix,stops,{seed:23}))
  expect(result.route.slice(1,-1).sort((a,b) => a-b)).toEqual(stops)
  expect([result.route[0],result.route.at(-1)]).toEqual([0,0])
})
