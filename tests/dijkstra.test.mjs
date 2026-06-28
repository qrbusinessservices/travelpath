/** Tests written for the Premsingh Padya Coventry Navigator prototype. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { dijkstra } from '../js/dijkstra.js';

test('chooses the lower-weight route', () => {
  const graph = {
    nodes: new Map([['A', {}], ['B', {}], ['C', {}], ['D', {}]]),
    adjacency: new Map([
      ['A', [{ to: 'B', weight: 2, id: 'AB' }, { to: 'C', weight: 8, id: 'AC' }]],
      ['B', [{ to: 'A', weight: 2, id: 'AB' }, { to: 'D', weight: 2, id: 'BD' }]],
      ['C', [{ to: 'A', weight: 8, id: 'AC' }, { to: 'D', weight: 1, id: 'CD' }]],
      ['D', [{ to: 'B', weight: 2, id: 'BD' }, { to: 'C', weight: 1, id: 'CD' }]]
    ])
  };
  const route = dijkstra(graph, 'A', 'D');
  assert.deepEqual(route.nodeIds, ['A', 'B', 'D']);
  assert.equal(route.distance, 4);
});
