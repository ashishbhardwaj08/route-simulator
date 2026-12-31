import { expectation, measure, tspQubo, type Sampling } from '../core/qubo'
import { seededRandom } from '../core/random'
import { StateVector } from '../core/stateVector'

// Classical VQE simulation with two layers of Y rotations and paired CNOTs.
export function solve(matrix: number[][], stops: number[], options: Sampling) {
  const model = tspQubo(matrix,stops)
  const { qubits, penalty } = model
  const random = seededRandom(options.seed ^ 0x5eed)
  const state = new StateVector(qubits)
  function evaluate(theta: number[]) {
    state.real.fill(0)
    state.real[0] = 1
    for (let q = 0; q < qubits; q++) state.rotateY(q,theta[q])
    for (let q = 1; q < qubits; q+=2) state.cnot(q-1,q)
    for (let q = 0; q < qubits; q++) state.rotateY(q,theta[q+qubits])
    return expectation(state,model)
  }

  // Simultaneous perturbation estimates all gradient components with two circuits.
  let angles = Array.from({length:2*qubits}, () => random()*Math.PI)
  const initial = evaluate(angles)
  let best = initial
  for (let step = 1; step <= 24; step++) {
    const signs = angles.map(() => random() < 0.5 ? -1 : 1)
    const shift = (amount: number) => angles.map((v,i) => v + amount*signs[i])
    const epsilon = 0.2/step**0.1
    const gradient = (evaluate(shift(epsilon))-evaluate(shift(-epsilon)))/(2*epsilon*penalty)
    const next = shift(-Math.tanh(gradient)*0.4/step**0.35)
    const value = evaluate(next)
    if (value < best) {
      angles = next
      best = value
    }
  }
  evaluate(angles)
  const result = measure(state,model,options)
  return { route: result.route, meta: { ...result.meta, initial, expectation: best } }
}
