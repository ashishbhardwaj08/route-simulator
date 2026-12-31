import { expect, test } from 'vitest'
import { solve } from '../src/algorithms/vqe'
import { StateVector } from '../src/core/stateVector'

test('Y rotations and VQE lower the QUBO expectation', () => {
  const state = new StateVector(1)
  state.rotateY(0,Math.PI)
  expect(state.real[1]).toBeCloseTo(1)
  const matrix = [[0,1,8],[9,0,2],[3,7,0]]
  const {meta,route} = solve(matrix,[1,2],{seed:17,shots:1024})
  expect(meta.expectation).toBeLessThan(meta.initial)
  expect(meta.optimalProbability).toBeLessThanOrEqual(meta.validProbability)
  expect(!!route).toBe(meta.hits > 0)
  expect(() => solve(matrix,[1,2,3,4,5],{seed:1,shots:1})).toThrow(/4 stops/)
})
