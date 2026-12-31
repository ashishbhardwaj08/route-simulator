import { expect, test } from 'vitest'
import { algorithms, distance } from '../src/core/routes'
import { generateCity } from '../src/core/city'
import { run, sweep } from '../src/worker/runner'

const city = generateCity({seed: 17, stops: 19, traffic: 55, mode: 'Direct', metric: 'Euclidean'})
const request = { ...city, vehicles: 3, selected: [...algorithms], seed: 17 }

test('sweep uses depot-relative angles and balanced sectors', () => {
  const nodes = [[4,4],[3,4],[4,5],[4,3],[5,4]].map(([x,y]) => ({x,y}))
  expect(sweep({nodes, matrix: nodes.map(() => []), vehicles: 2, selected: []})).toEqual([[3,4],[2,1]])
})

test('every solver covers each stop once and measures directed round trips', () => {
  const rows = run(request)
  const optimum = rows.find(r => r.name === 'Held-Karp')!
  for (const row of rows) {
    expect(row.trips.map(t => t.route.length)).toEqual([8,8,9])
    expect(row.trips.flatMap(t => t.route.slice(1,-1)).sort((a,b) => a-b))
      .toEqual(city.nodes.slice(1).map((_,i) => i+1))
    for (const t of row.trips) {
      expect([t.route[0], t.route.at(-1)]).toEqual([0,0])
      expect(t.distance).toBe(distance(city.matrix,t.route))
    }
    expect(row.distance).toBeCloseTo(distance(city.matrix,row.route))
    expect(row.distance).toBeGreaterThanOrEqual(optimum.distance - 1e-8)
    expect(row.feasible).toBe(true)
    if (['2-Opt','Or-Opt','Genetic Algorithm','Ant Colony','Simulated Annealing'].includes(row.name)) {
      expect(row.history.at(-1)?.distance).toBeCloseTo(row.distance)
      row.history.forEach((p,i) => {
        if (i) expect(p.distance).toBeLessThanOrEqual(row.history[i-1].distance + 1e-8)
      })
    }
  }
})

test('limits include the return leg and allow equality', () => {
  const nodes = [{x:0,y:0},{x:1,y:0},{x:0,y:1}]
  const input = {nodes, vehicles:2, matrix:[[0,2,3],[3,0,2],[4,2,0]], selected:['Held-Karp' as const]}
  const [row] = run({...input, maxLength:5})
  expect(row.trips.map(t => t.overLimit)).toEqual([false,true])
  expect(row.feasible).toBe(false)
  expect(run({...input,maxLength:7})[0].feasible).toBe(true)
})

test('rotating a balanced sweep can avoid an over-limit leg', () => {
  const nodes = [[0,0],[0,-1],[1,0],[0,1],[-1,0]].map(([x,y]) => ({x,y}))
  const matrix: number[][] = nodes.map((_,i) => nodes.map((_,j) => i === j ? 0 : 1))
  matrix[1][2] = matrix[2][1] = 10
  const input = { nodes, matrix, vehicles:2, selected:['Held-Karp' as const] }
  expect(sweep(input)).toEqual([[1,2],[3,4]])
  const [row] = run({...input, maxLength:3})
  expect(row.feasible).toBe(true)
  expect(row.trips.map(t => t.distance)).toEqual([3,3])
})
