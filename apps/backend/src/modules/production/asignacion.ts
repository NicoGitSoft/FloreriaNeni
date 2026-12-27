// Integral min-cost flow. Reverse edges let a later requirement reassign a stem
// already used by a flexible bouquet. Costs favor stock, then variety.
type Edge = { to: number, left: number, cost: number, reverse: number }

export class Allocation {
  private edges: Edge[][] = [[], []]
  readonly source = 0
  readonly sink = 1

  node() { return this.edges.push([]) - 1 }

  link(from: number, to: number, capacity: number, cost = 0) {
    const edge = { to, left: capacity, cost, reverse: this.edges[to].length }
    this.edges[from].push(edge)
    this.edges[to].push({ to: from, left: 0, cost: -cost, reverse: this.edges[from].length - 1 })
    return () => capacity - edge.left
  }

  run() {
    for (;;) {
      const distance = this.edges.map(() => Infinity)
      const path: Edge[] = []
      const queue = [this.source]
      distance[this.source] = 0
      const queued = new Set(queue)
      for (let i = 0; i < queue.length; i++) {
        const from = queue[i]
        queued.delete(from)
        for (const edge of this.edges[from]) {
          const d = distance[from] + edge.cost
          if (!edge.left || d >= distance[edge.to]) continue
          distance[edge.to] = d
          path[edge.to] = edge
          if (!queued.has(edge.to)) queue.push(edge.to)
          queued.add(edge.to)
        }
      }
      if (!path[this.sink]) return
      const route: Edge[] = []
      for (let at = this.sink; at !== this.source;) {
        const edge = path[at]
        route.push(edge)
        at = this.edges[at][edge.reverse].to
      }
      const flow = Math.min(...route.map(e => e.left))
      for (const edge of route) {
        edge.left -= flow
        this.edges[edge.to][edge.reverse].left += flow
      }
    }
  }
}
