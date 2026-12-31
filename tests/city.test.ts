import { expect, test } from 'vitest'
import { buildDistanceMatrix, generateCity, type CityOptions } from '../src/core/city'

const options: CityOptions = { stops: 100, seed: 0, metric: 'Euclidean', mode: 'Direct', traffic: 60 }

test('replaying a seed reproduces all nodes and directed costs', () => {
  const city = generateCity(options)
  expect(generateCity(options)).toEqual(city)
  expect(generateCity({ ...options, seed: 1 }).nodes).not.toEqual(city.nodes)
  expect(new Set(city.nodes.map(node => JSON.stringify(node))).size).toBe(101)
  expect(city.matrix).toHaveLength(101)
  expect(city.matrix.every((row, i) => row.length === 101 && row[i] === 0)).toBe(true)
})

test('seeds vary depot positions and allow uneven coverage of the map', () => {
  const cities = Array.from({ length: 32 }, (_, seed) =>
    generateCity({ ...options, seed, stops: 12 }).nodes)
  expect(new Set(cities.map(([depot]) => JSON.stringify(depot))).size).toBeGreaterThan(1)
  expect(cities.some(([, ...stops]) => stops.every(p => p.x >= 50 || p.y >= 50))).toBe(true)
  for (const [depot, ...stops] of cities) {
    expect(stops.every(p => Math.hypot(p.x - depot.x, p.y - depot.y) > 8)).toBe(true)
  }
})

test('traffic changes directed costs within bounds without moving stops', () => {
  const city = generateCity({ ...options, stops: 5 })
  const base = generateCity({ ...options, stops: 5, traffic: 0 })
  expect(city.nodes).toEqual(base.nodes)
  expect(city.matrix[0][1]).not.toBe(city.matrix[1][0])
  city.matrix.forEach((row, i) => row.forEach((cost, j) => {
    expect(cost).toBeGreaterThanOrEqual(base.matrix[i][j])
    expect(cost).toBeLessThanOrEqual(base.matrix[i][j] * 1.6)
  }))
})

test('direct distances use the chosen metric and grid streets follow axes', () => {
  const nodes = [{ x: 1, y: 1 }, { x: 4, y: 5 }]
  const direct = { ...options, traffic: 0 }
  expect(buildDistanceMatrix(nodes, direct)).toEqual([[0, 5], [5, 0]])
  expect(buildDistanceMatrix(nodes, { ...direct, metric: 'Manhattan' })[0][1]).toBe(7)
  expect(buildDistanceMatrix(nodes, { ...direct, mode: 'Road Grid' })[0][1]).toBe(7)
})

test('Dijkstra detours around closures and renders only open edges', () => {
  const grid = { ...options, mode: 'Road Grid' as const, traffic: 0 }
  const { roads, matrix } = generateCity(grid)
  const { points, streets, blocked, paths } = roads!
  expect(blocked.length).toBeGreaterThan(0)
  const [a,b] = blocked[0]
  expect(buildDistanceMatrix([points[a], points[b]], grid)[0][1]).toBe(18)
  const open = new Set(streets.flatMap(([u,v]) => [u+','+v,v+','+u]))
  paths.forEach((row,i) => row.forEach((path,j) => {
    const length = path.slice(1).reduce((sum,p,k) =>
      sum + Math.abs(p.x-path[k].x) + Math.abs(p.y-path[k].y), 0)
    expect(matrix[i][j]).toBeCloseTo(length)
    expect(path.every((p,k) => !k || open.has(points.indexOf(path[k-1])+','+points.indexOf(p)))).toBe(true)
  }))
})

test('grid traffic is directed and reproducible without changing closures', () => {
  const grid = { ...options, stops: 10, mode: 'Road Grid' as const }
  const city = generateCity(grid)
  expect(generateCity(grid).matrix).toEqual(city.matrix)
  expect(city.matrix[0][1]).not.toBe(city.matrix[1][0])
  expect(generateCity({...grid,traffic:0}).roads!.blocked).toEqual(city.roads!.blocked)
})

test('both modes keep the same continuous, spaced positions', () => {
  const { nodes } = generateCity(options)
  const grid = generateCity({ ...options, mode: 'Road Grid' })
  expect(grid.nodes).toEqual(nodes)
  nodes.forEach(({x,y},i) => {
    expect(Number.isInteger(x)).toBe(false)
    expect(Number.isInteger(y)).toBe(false)
    expect(nodes.slice(0,i).every(p => Math.hypot(p.x-x,p.y-y) >= 4)).toBe(true)
    expect(grid.roads!.paths[0][i].at(-1)).toEqual(nodes[i])
  })
})
