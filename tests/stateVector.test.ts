import { expect, test } from 'vitest'
import { StateVector } from '../src/core/stateVector'

test('Hadamard splits probability and is its own inverse', () => {
  const state = new StateVector(1)
  state.hadamard(0)
  expect(state.probability(0)).toBeCloseTo(0.5)
  expect(state.probability(1)).toBeCloseTo(0.5)
  state.hadamard(0)
  expect(state.probability(0)).toBeCloseTo(1)
  expect(state.probability(1)).toBeCloseTo(0)
})

test('controlled NOT creates a Bell pair and undoes it', () => {
  const state = new StateVector(2)
  state.hadamard(0)
  state.cnot(0,1)
  expect(state.probability(0)).toBeCloseTo(0.5)
  expect(state.probability(3)).toBeCloseTo(0.5)
  expect(state.probability(1) + state.probability(2)).toBe(0)
  state.cnot(0,1)
  expect(state.probability(1)).toBeCloseTo(0.5)
  expect(() => state.cnot(1,1)).toThrow()
  expect(() => new StateVector(17)).toThrow()
})

test('X mixer and reverse control preserve complex amplitudes', () => {
  const state = new StateVector(2)
  state.mix(1, Math.PI/2)
  state.cnot(1,0)
  expect(state.imag[3]).toBeCloseTo(-1)
})
