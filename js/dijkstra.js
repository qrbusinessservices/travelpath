/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * Dijkstra's algorithm finds the minimum total corridor distance between the
 * elevator lobby and a unit. The algorithm is independent of the building data,
 * which means the same tested code can route on Floor 1, Floor 2, or a future
 * facility graph.
 */

class MinPriorityQueue {
  constructor() {
    this.items = [];
  }

  enqueue(value, priority) {
    this.items.push({ value, priority });
    this.#bubbleUp(this.items.length - 1);
  }

  dequeue() {
    if (this.items.length === 0) return null;
    const first = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0 && last) {
      this.items[0] = last;
      this.#bubbleDown(0);
    }
    return first;
  }

  get size() {
    return this.items.length;
  }

  #bubbleUp(index) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.items[parent].priority <= this.items[index].priority) break;
      [this.items[parent], this.items[index]] = [this.items[index], this.items[parent]];
      index = parent;
    }
  }

  #bubbleDown(index) {
    const length = this.items.length;
    while (true) {
      const left = (index * 2) + 1;
      const right = left + 1;
      let smallest = index;

      if (left < length && this.items[left].priority < this.items[smallest].priority) {
        smallest = left;
      }
      if (right < length && this.items[right].priority < this.items[smallest].priority) {
        smallest = right;
      }
      if (smallest === index) break;

      [this.items[index], this.items[smallest]] = [this.items[smallest], this.items[index]];
      index = smallest;
    }
  }
}

export function dijkstra(graph, startNodeId, destinationNodeId) {
  if (!graph.nodes.has(startNodeId)) {
    throw new Error(`Routing start node ${startNodeId} does not exist.`);
  }
  if (!graph.nodes.has(destinationNodeId)) {
    throw new Error(`Routing destination node ${destinationNodeId} does not exist.`);
  }

  const distances = new Map();
  const previous = new Map();
  const previousEdge = new Map();
  const queue = new MinPriorityQueue();

  for (const nodeId of graph.nodes.keys()) {
    distances.set(nodeId, Number.POSITIVE_INFINITY);
  }

  distances.set(startNodeId, 0);
  queue.enqueue(startNodeId, 0);

  while (queue.size > 0) {
    const current = queue.dequeue();
    if (!current) break;

    const currentId = current.value;
    const knownDistance = distances.get(currentId);
    if (current.priority > knownDistance) continue;
    if (currentId === destinationNodeId) break;

    const neighbours = graph.adjacency.get(currentId) || [];
    for (const edge of neighbours) {
      const nextDistance = knownDistance + edge.weight;
      if (nextDistance < distances.get(edge.to)) {
        distances.set(edge.to, nextDistance);
        previous.set(edge.to, currentId);
        previousEdge.set(edge.to, edge);
        queue.enqueue(edge.to, nextDistance);
      }
    }
  }

  if (!Number.isFinite(distances.get(destinationNodeId))) {
    return null;
  }

  const nodeIds = [];
  const edges = [];
  let cursor = destinationNodeId;

  while (cursor !== undefined) {
    nodeIds.unshift(cursor);
    const edge = previousEdge.get(cursor);
    if (edge) edges.unshift({ ...edge, from: previous.get(cursor) });
    cursor = previous.get(cursor);
  }

  return {
    distance: distances.get(destinationNodeId),
    nodeIds,
    edges
  };
}
