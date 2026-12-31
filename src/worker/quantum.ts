import { solve as qaoa } from '../algorithms/qaoa'
import { solve as grover } from '../algorithms/grover'
import { solve as anneal } from '../algorithms/quantumAnnealing'
import { solve as vqe } from '../algorithms/vqe'
import { solve as walk } from '../algorithms/quantumWalk'
import { solve as genetic } from '../algorithms/quantumGenetic'
import { distance } from '../core/routes'
import type { Sampling } from '../core/qubo'
import { experiments, type Method } from '../core/experiments'

export type Experiment = Sampling & { matrix: number[][], method: Method }

const solvers = {
  QAOA: qaoa, 'Grover Search': grover, 'Quantum Annealing': anneal,
  'VQE Router': vqe, 'Quantum Walk': walk, 'Quantum Genetic': genetic,
}

export function simulate(input: Experiment) {
  const { matrix, method } = input
  const stops = matrix.slice(1).map((_,i) => i+1)
  if (stops.length < 1 || stops.length > experiments[method].limit)
    throw new RangeError('Stop count outside method limit')
  const start = performance.now()
  const result = solvers[method](matrix, stops, input)
  return { ...result, runtime: performance.now()-start,
    distance: result.route ? distance(matrix,result.route) : null }
}
