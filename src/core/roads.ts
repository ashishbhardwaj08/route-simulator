import type { Point, CityOptions } from './city'
import { seededRandom } from './random'

type Edge = { to: number, cost: number }

// One Dijkstra search per source supplies every destination and its map path.
function shortestPaths(graph: Edge[][], source: number) {
  const costs = graph.map(() => Infinity)
  const previous = graph.map(() => -1)
  const done = graph.map(() => false)
  costs[source] = 0
  for (;;) {
    let u = -1
    for (let i = 0; i < graph.length; i++)
      if (!done[i] && (u < 0 || costs[i] < costs[u])) u = i
    if (u < 0) return { costs, previous }
    done[u] = true
    for (const { to, cost } of graph[u]) {
      if (costs[u] + cost < costs[to]) {
        costs[to] = costs[u] + cost
        previous[to] = u
      }
    }
  }
}

export function buildRoadGrid(nodes: Point[], options: CityOptions) {
  const random = seededRandom(options.seed)
  const axis = (key: keyof Point) => [...new Set([
    ...Array.from({ length: 15 }, (_, i) => 8 + i * 6), ...nodes.map(p => p[key]).filter(v => v < 6 || v > 94),
  ])].sort((a,b) => a-b)
  const xs = axis('x')
  const ys = axis('y')
  const points = ys.flatMap(y => xs.map(x => ({ x, y })))
  const graph: Edge[][] = points.map(() => [])
  const blocked: [number, number][] = []
  const streets: [number, number][] = []
  const width = xs.length
  function connect(i: number, j: number) {
    streets.push([i,j])
    const length = Math.abs(points[i].x - points[j].x) + Math.abs(points[i].y - points[j].y)
    const cost = () => length * (1 + random() * options.traffic / 100)
    graph[i].push({ to: j, cost: cost() })
    graph[j].push({ to: i, cost: cost() })
  }
  points.forEach((_, i) => {
    // Keep at least one link left or up so every intersection reaches the origin.
    const neighbors = []
    if (i % width) neighbors.push(i-1)
    if (i >= width) neighbors.push(i-width)
    if (neighbors.length === 2 && random() < 0.35)
      blocked.push([i, neighbors.splice(Math.floor(random()*2), 1)[0]])
    for (const j of neighbors) connect(i,j)
  })
  // A short access road joins each off-grid point to its nearest junction.
  // Adding entire streets for every coordinate would grow the graph quadratically.
  const nearest = (axis: number[], value: number) => axis.reduce((a,b) =>
    Math.abs(a-value) <= Math.abs(b-value) ? a : b)
  const sites = nodes.map(({x,y}) => {
    const column = nearest(xs,x)
    const row = nearest(ys,y)
    let id = ys.indexOf(row)*width + xs.indexOf(column)
    for (const p of [{ x, y: row }, { x,y }]) {
      if (points[id].x === p.x && points[id].y === p.y) continue
      const next = points.push(p) - 1
      graph.push([])
      connect(id, next)
      id = next
    }
    return id
  })
  const searches = sites.map(id => shortestPaths(graph, id))
  const matrix = searches.map(({ costs }) => sites.map(id => costs[id]))
  const paths = searches.map(({ previous }) => sites.map(id => {
    const path = []
    for (let i = id; i !== -1; i = previous[i]) path.push(points[i])
    return path.reverse()
  }))
  return { matrix, roads: { points, streets, blocked, paths } }
}
