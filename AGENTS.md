# Project: Route Optimization Simulator
## Stack
React + TypeScript (strict) + Vite + Tailwind + Recharts + Vitest.
Frontend only. No backend.
## Structure
src/core/ types, seeded random, distance matrix (no React)
src/algorithms/ one file per algorithm (no React)
src/worker/ Web Worker that runs algorithms
src/components/ UI
tests/ Vitest tests
## Algorithm contract
solve(matrix: number[][], stops: number[], options) => { route: number[], meta }
Node 0 is the depot. Every route starts and ends at 0.
The distance matrix may be asymmetric.
All randomness uses the seeded generator, never Math.random.
Distance and runtime are measured by the runner, not by each algorithm.
## Rules
- Do one task at a time and stop when it is done.
- Run `npm test` and `npm run build` before saying a task is complete.
- Never fake results or hardcode outputs.
- Label every quantum method as a classical simulation or quantum-inspired
heuristic.
- Explain new algorithms in short comments I can study.