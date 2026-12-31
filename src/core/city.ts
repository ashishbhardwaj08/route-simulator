import { buildRoadGrid } from './roads'
import { seededRandom } from './random'

export interface CityOptions {
  stops: number
  seed: number
  metric: 'Euclidean' | 'Manhattan'
  mode: 'Direct' | 'Road Grid'
  traffic: number
}

export type Point = { x: number, y: number }

export function buildDistanceMatrix(nodes: Point[], options: CityOptions) {
  if (options.mode === 'Road Grid') return buildRoadGrid(nodes, options).matrix
  const random = seededRandom(options.seed)
  return nodes.map(a => nodes.map(b => {
    const dx = Math.abs(a.x - b.x)
    const dy = Math.abs(a.y - b.y)
    const distance = options.metric === 'Manhattan'
      ? dx + dy : Math.hypot(dx, dy)
    // Each direction gets its own delay, up to the selected percentage.
    return distance * (1 + random() * options.traffic / 100)
  }))
}

export function generateCity(options: CityOptions) {
  if (!Number.isInteger(options.stops) || options.stops < 2 || options.stops > 100)
    throw new RangeError('Expected 2 to 100 stops')

  const random = seededRandom(options.seed)
  // Continuous positions with a margin for markers near the canvas edge.
  const point = () => ({ x: 6 + 88 * random(), y: 6 + 88 * random() })
  const depot = point()
  const nodes = [depot]
  const sites = Array.from({ length: 600 }, point)
    .filter(p => Math.hypot(p.x - depot.x, p.y - depot.y) > 8)
  // Spread centers across free sites without assigning them to quadrants.
  const count = 2 + Math.floor(random() * Math.max(0, Math.min(4, Math.floor(options.stops / 2) - 1)))
  let candidates = sites
  const centers = Array.from({ length: count }, () => {
    const pool = candidates.length ? candidates : sites
    const center = pool[Math.floor(random() * pool.length)]
    candidates = candidates.filter(p => Math.hypot(p.x - center.x, p.y - center.y) >= 24)
    return { ...center, spread: 12 + random() * 24 }
  })
  for (let i = 0; i < options.stops; i++) {
    // Give each cluster a stop, then let their populations vary.
    const center = centers[i] ?? centers[Math.floor(random() * count)]
    // Random jitter varies the shape while favoring sites close to the center.
    let best = -1
    let score = Infinity
    sites.forEach(({ x, y }, index) => {
      const cost = Math.hypot(x - center.x, y - center.y) + random() * center.spread
      if (cost < score && nodes.every(p => Math.hypot(x - p.x, y - p.y) >= 4)) {
        best = index
        score = cost
      }
    })
    if (best < 0) throw new Error('No free stop positions')
    const [stop] = sites.splice(best, 1)
    nodes.push(stop)
  }
  const network = options.mode === 'Road Grid' ? buildRoadGrid(nodes, options)
    : { matrix: buildDistanceMatrix(nodes, options), roads: undefined }
  return { nodes, ...network, options }
}
