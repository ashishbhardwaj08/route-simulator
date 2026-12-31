import { expectation, measure, tspQubo, type Sampling } from '../core/qubo'
import { StateVector } from '../core/stateVector'

// Classical state-vector simulation of one QAOA layer.
export function solve(matrix: number[][], stops: number[], options: Sampling) {
  const model = tspQubo(matrix, stops)
  const { qubits, energy, penalty } = model
  const state = new StateVector(qubits)
  const amplitude = 1 / Math.sqrt(energy.length)
  function circuit(gamma: number, beta: number) {
    // Apply the diagonal phase to the uniform H^n state in one pass.
    for (let i = 0; i < energy.length; i++) {
      const phase = gamma * energy[i] / penalty
      state.real[i] = amplitude * Math.cos(phase)
      state.imag[i] = -amplitude * Math.sin(phase)
    }
    for (let q = 0; q < qubits; q++) state.mix(q,beta)
    return expectation(state, model)
  }

  // Coarse grid then local refinement minimizes expected penalized energy.
  let gamma = 0, beta = 0, value = circuit(0,0)
  function tryAngles(g: number, b: number) {
    const candidate = circuit(g,b)
    if (candidate < value) {
      gamma = g
      beta = b
      value = candidate
    }
  }
  for (const g of [0.04,0.1,0.2,0.4,0.8])
    for (const b of [-0.2,-0.45,-0.7,-1]) tryAngles(g,b)
  for (const step of [0.05,0.025,0.0125,0.00625]) {
    const g = gamma, b = beta
    for (const sign of [-1,1]) {
      tryAngles(g + sign*step,b)
      tryAngles(g,b + sign*step*2)
    }
  }
  circuit(gamma,beta)
  const result = measure(state, model, options)
  return { route: result.route, meta: { ...result.meta, gamma, beta, expectation: value } }
}
