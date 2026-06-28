/** Tests written for the Premsingh Padya Coventry Navigator prototype. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildFloorGraph, graphWithUnitDestination } from '../js/graph-builder.js';
import { dijkstra } from '../js/dijkstra.js';
import { createRouteInstructions } from '../js/instructions.js';

function readJson(relative) {
  return JSON.parse(fs.readFileSync(new URL(relative, import.meta.url)));
}

function instructionsFor(unit) {
  const floor = readJson(`../data/floor${unit.floor}.json`);
  const base = buildFloorGraph(floor);
  const placed = graphWithUnitDestination(base, unit);
  const route = dijkstra(placed.graph, placed.startNodeId, placed.destinationNodeId);
  return createRouteInstructions(route, placed.graph, unit, placed.destination);
}

test('split-row odd doors are left and even doors are right when facing away from M', () => {
  const base = {
    row: 'A', floor: 2, isMini: false,
    range: { minimum: 201, maximum: 246 }
  };
  const odd = instructionsFor({ ...base, id: 'A221', number: 221, isEven: false });
  const even = instructionsFor({ ...base, id: 'A222', number: 222, isEven: true });

  assert.equal(odd.parity.side, 'left');
  assert.equal(even.parity.side, 'right');
  assert.match(odd.parity.text, /Odd-numbered doors are on your left/i);
  assert.match(even.parity.text, /even-numbered doors are on your right/i);
});

test('Floor 1 directions explain the front keypad and M Street doors', () => {
  const result = instructionsFor({
    id: 'A121', row: 'A', number: 121, floor: 1,
    isMini: false, isEven: false,
    range: { minimum: 101, maximum: 146 }
  });
  const text = result.directions.map((item) => item.detail).join(' ');
  assert.match(text, /five-digit access code followed by the # key/i);
  assert.match(text, /At the central Metcalfe Street \(M Row\), turn right/i);
});


test('spoken directions include the Ottawa street alias and row letter', () => {
  const result = instructionsFor({
    id: 'N223', row: 'N', number: 223, floor: 2,
    isMini: false, isEven: false,
    range: { minimum: 201, maximum: 246 }
  });
  assert.match(result.summary, /Navan Road \(N Row\)/i);
  assert.match(result.speechText, /Navan Road \(N Row\)/i);
});


test('mini units describe top and bottom stacking instead of aisle parity', () => {
  const result = instructionsFor({
    id: 'DM102', row: 'DM', number: 102, floor: 1,
    isMini: true, isEven: true, accessZone: 'outside-gate'
  });
  assert.match(result.summary, /stacked in top-and-bottom pairs/i);
  assert.match(result.parity.text, /DM101 is the top box and DM102 is the bottom box/i);
});
