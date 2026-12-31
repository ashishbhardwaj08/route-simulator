export const experiments = {
  QAOA: {
    limit: 4, circuit: true, inspired: false,
    description: 'One layer applies cost phases and X rotations. A classical search adjusts gamma and beta to lower expected QUBO energy. Energies are divided by the constraint penalty for the phase step.',
  },
  'Grover Search': {
    limit: 7, circuit: false, inspired: false,
    description: 'Each permutation has a route number. Grover iterations flip the sign of cheaper routes and reflect amplitudes about their mean. Samples update the threshold. The search budget does not guarantee a minimum.',
  },
  'Quantum Annealing': {
    limit: 4, circuit: false, inspired: false,
    description: 'Path-integral Monte Carlo couples copies of the QUBO in a ring. As the transverse field decreases, the copies favor agreement. The best valid visit is retained. Visits are correlated.',
  },
  'VQE Router': {
    limit: 4, circuit: true, inspired: false,
    description: 'Two layers of Y rotations surround paired CNOT gates. A classical optimizer perturbs the angles together and keeps changes that reduce expected QUBO energy.',
  },
  'Quantum Walk': {
    limit: 7, circuit: false, inspired: true,
    description: 'A two-direction walk moves around a cycle of route numbers. Cheaper tours flip the sign of their amplitudes before the directions mix. Samples compete with the current best.',
  },
  'Quantum Genetic': {
    limit: 100, circuit: false, inspired: true,
    description: 'Each stop gets a sampled binary sort key. Sorting gives a tour. Probability angles rotate toward the best keys each generation while retaining a chance of mutation.',
  },
} as const
export type Method = keyof typeof experiments
