import { simulate } from '../src/worker/quantum'
﻿import { expect, test } from 'vitest'
import { solve } from '../src/algorithms/qaoa'
import { measure, tspQubo } from '../src/core/qubo'
import { StateVector } from '../src/core/stateVector'
import { distance } from '../src/core/routes'

const matrix = [[0,1,8],[9,0,2],[3,7,0]]
const options = {seed: 123, shots: 1024}
test('directed fixed-depot QUBO separates invalid strings from both tours', () => {
  const model = tspQubo(matrix,[1,2])
  expect(model.valid.size).toBe(2)
  expect(model.energy[9]).toBe(6)
  expect(model.energy[6]).toBe(24)
  model.energy.forEach((e,i) => {
    if (!model.valid.has(i)) expect(e).toBeGreaterThan(24)
  })
  const state = new StateVector(4)
  for (let q = 0; q < 4; q++) state.hadamard(q)
  const {meta} = measure(state,model,options)
  expect(meta.validProbability).toBeCloseTo(2/16)
  expect(meta.optimalProbability).toBeCloseTo(1/16)
  expect(measure(state,model,{seed:0,shots:1}).route).toBeNull()
})

test('QAOA optimizes both angles reproducibly and counts tied optima', () => {
  const tied = matrix.map(row => row.map(v => Number(v>0)))
  const result = solve(tied,[1,2],options)
  expect(result).toEqual(solve(tied,[1,2],options))
  expect(result.meta.gamma).not.toBe(0)
  expect(result.meta.beta).not.toBe(0)
  expect(result.meta.validProbability).toBeCloseTo(result.meta.optimalProbability)
  expect(result.meta.validProbability).toBeGreaterThan(0)
  expect(result.meta.validProbability).toBeLessThanOrEqual(1)
})

test('16-qubit simulation and hard stop limit', () => {
  const costs = Array.from({length:5},(_,i) => Array.from({length:5},(_,j) => Math.abs(i-j)))
  const model = tspQubo(costs,[1,2,3,4])
  expect(model.valid.size).toBe(24)
  for (const [bits, route] of model.valid) expect(model.energy[bits]).toBe(distance(costs,route))
  const result = solve(costs,[1,2,3,4],options)
  expect(result.meta.qubits).toBe(16)
  expect(result.meta.optimalProbability).toBeLessThanOrEqual(result.meta.validProbability)
  expect(Boolean(result.route)).toBe(result.meta.hits > 0)
  expect(() => solve(costs,[1,2,3,4,5],options)).toThrow(/4 stops/)
})

test('a missed measurement leaves both route and distance empty in the worker', () => {
  const result = simulate({method:'QAOA',matrix,seed:1,shots:1})
  expect(result.route).toBeNull()
  expect(result.distance).toBeNull()
})
