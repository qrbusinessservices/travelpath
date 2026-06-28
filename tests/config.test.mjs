/** Tests written for the Premsingh Padya Coventry Navigator prototype. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildFloorGraph, graphWithUnitDestination } from '../js/graph-builder.js';
import { dijkstra } from '../js/dijkstra.js';

function readJson(relative) {
  return JSON.parse(fs.readFileSync(new URL(relative, import.meta.url)));
}

for (const floorNumber of [1, 2]) {
  test(`Floor ${floorNumber} graph routes to every configured street`, () => {
    const floor = readJson(`../data/floor${floorNumber}.json`);
    const rules = readJson('../data/unit-rules.json');
    const graph = buildFloorGraph(floor);
    const floorRule = rules.floorRules[String(floorNumber)];

    for (const row of Object.keys(floor.streets)) {
      const range = floorRule.rowOverrides[row] || {
        minimum: floorRule.defaultMinimum,
        maximum: floorRule.defaultMaximum
      };
      const definition = floor.streets[row];
      const number = definition.numberingBranches?.length
        ? definition.numberingBranches.at(-1).minimum
        : Math.floor((range.minimum + range.maximum) / 2);
      const unit = {
        id: `${row}${number}`,
        row,
        number,
        floor: floorNumber,
        isMini: false,
        isEven: number % 2 === 0,
        range
      };
      const withDestination = graphWithUnitDestination(graph, unit);
      const route = dijkstra(withDestination.graph, floor.defaultStartNode, withDestination.destinationNodeId);
      assert.ok(route, `Expected a route to ${unit.id}`);
      assert.ok(route.distance >= 0);
    }
  });
}


test('entry workflow keeps loading-dock vehicle access within office hours', () => {
  const facility = readJson('../data/facility.json');
  const loadingDock = facility.startingPoints.find((point) => point.id === 'loading-dock-approach');
  assert.ok(loadingDock);
  assert.equal(loadingDock.availableWhenOpen, true);
  assert.equal(loadingDock.availableWhenClosed, false);
  assert.match(loadingDock.instructions.join(' '), /side vehicle gate is normally closed/i);
  assert.match(loadingDock.instructions.join(' '), /authorized staff member/i);
});

test('every animated access path uses configured access-map nodes', () => {
  const facility = readJson('../data/facility.json');
  const nodes = new Set(facility.accessJourneyMap.nodes.map((node) => node.id));
  for (const point of facility.startingPoints) {
    assert.ok(point.motionPath.length > 1, `${point.id} needs a visible motion path`);
    for (const nodeId of point.motionPath) {
      assert.ok(nodes.has(nodeId), `${point.id} references missing node ${nodeId}`);
    }
  }
});

test('A–E numbering restarts from M Street for the second half', () => {
  const floor1 = readJson('../data/floor1.json');
  const graph1 = buildFloorGraph(floor1);
  const common = {
    row: 'A',
    floor: 1,
    isMini: false,
    range: { minimum: 101, maximum: 146 }
  };

  const leftEnd = graphWithUnitDestination(graph1, {
    ...common,
    id: 'A120',
    number: 120,
    isEven: true
  });
  const rightStart = graphWithUnitDestination(graph1, {
    ...common,
    id: 'A121',
    number: 121,
    isEven: false
  });

  assert.equal(leftEnd.destination.branch.id, 'center-to-left');
  assert.deepEqual(leftEnd.destination.path, ['M_START', 'A_START']);
  assert.equal(rightStart.destination.branch.id, 'center-to-right');
  assert.deepEqual(rightStart.destination.path, ['M_START', 'A_END']);
  assert.equal(leftEnd.startNodeId, 'SECURE_GATE');
});

test('paired odd and even doors share one walking position', () => {
  const floor2 = readJson('../data/floor2.json');
  const graph2 = buildFloorGraph(floor2);
  const common = {
    row: 'A',
    floor: 2,
    isMini: false,
    range: { minimum: 201, maximum: 246 }
  };
  const odd = graphWithUnitDestination(graph2, {
    ...common,
    id: 'A221',
    number: 221,
    isEven: false
  });
  const even = graphWithUnitDestination(graph2, {
    ...common,
    id: 'A222',
    number: 222,
    isEven: true
  });

  assert.equal(odd.destination.branch.id, 'center-to-right');
  assert.equal(even.destination.branch.id, 'center-to-right');
  assert.equal(odd.destination.x, even.destination.x);
  assert.equal(odd.destination.y, even.destination.y);
});

test('front keypad instructions require five digits followed by #', () => {
  const facility = readJson('../data/facility.json');
  const allInstructions = [
    ...facility.afterHoursInstructions,
    ...facility.startingPoints.flatMap((point) => point.instructions)
  ].join(' ');
  assert.match(allInstructions, /five-digit access code followed by the # key/i);
  assert.match(allInstructions, /before the M Street secured doors/i);
});


test('Floor 2 matches the supplied A–O sketch structure', () => {
  const floor2 = readJson('../data/floor2.json');
  assert.deepEqual(floor2.streets.A.path, ['A_H', 'A_M', 'A_I']);
  assert.deepEqual(floor2.streets.G.path, ['G_H', 'G_M', 'G_I']);
  assert.deepEqual(floor2.streets.L.path, ['L_H', 'L_M', 'L_I']);
  assert.deepEqual(floor2.streets.J.path, ['A_I', 'N_J']);
  assert.deepEqual(floor2.streets.K.path, ['G_I', 'N_K', 'O_K']);
  assert.deepEqual(floor2.streets.N.path, ['N_J', 'N_K']);
  assert.deepEqual(floor2.streets.O.path, ['O_BOTTOM', 'O_K', 'O_TOP']);
  assert.equal(floor2.landmarks.filter((item) => /Elevator [12]/.test(item.label)).length, 2);
  assert.match(floor2.miniUnitArea.location, /before the two elevators/i);
});

test('Floor 2 split rows include A–G and L', () => {
  const floor2 = readJson('../data/floor2.json');
  for (const row of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) {
    assert.equal(floor2.streets[row].numberingModel, 'split-from-center');
    assert.equal(floor2.streets[row].numberingBranches[0].minimum, 201);
    assert.equal(floor2.streets[row].numberingBranches[1].minimum, 221);
  }
});

test('every configured row has an Ottawa street alias', () => {
  for (const floorNumber of [1, 2]) {
    const floor = readJson(`../data/floor${floorNumber}.json`);
    for (const [row, definition] of Object.entries(floor.streets)) {
      assert.ok(definition.streetName, `${row} on Floor ${floorNumber} needs a streetName`);
      assert.ok(definition.mapLabel, `${row} on Floor ${floorNumber} needs a mapLabel`);
    }
  }
});


test('Floor 2 M row stops at G and does not link directly to L', () => {
  const floor2 = readJson('../data/floor2.json');
  assert.deepEqual(floor2.streets.M.path, ['A_M', 'B_M', 'C_M', 'D_M', 'E_M', 'F_M', 'G_M']);
  assert.ok(!floor2.streets.M.path.includes('L_M'));
});


test('L Row on Floor 2 starts from H instead of M', () => {
  const floor2 = readJson('../data/floor2.json');
  assert.deepEqual(floor2.streets.L.path, ['L_H', 'L_M', 'L_I']);
  assert.equal(floor2.streets.L.numberingModel, 'continuous-from-left');
  assert.ok(!('numberingBranches' in floor2.streets.L));
  assert.match(floor2.streets.L.numberingNote, /L201 begins at the H end/i);
});

test('starting points include both front of bay door and in the bay', () => {
  const facility = readJson('../data/facility.json');
  const ids = facility.startingPoints.map((point) => point.id);
  assert.ok(ids.includes('bay'));
  assert.ok(ids.includes('in-bay'));
  const inBay = facility.startingPoints.find((point) => point.id === 'in-bay');
  assert.match(inBay.instructions.join(' '), /already in the bay/i);
});


test('Version 1.7 includes row signboards and moving direction arrows', () => {
  const mapRenderer = fs.readFileSync(new URL('../js/map-renderer.js', import.meta.url), 'utf8');
  const accessAnimator = fs.readFileSync(new URL('../js/access-animator.js', import.meta.url), 'utf8');
  const componentsCss = fs.readFileSync(new URL('../css/components.css', import.meta.url), 'utf8');
  const responsiveCss = fs.readFileSync(new URL('../css/responsive.css', import.meta.url), 'utf8');

  assert.match(mapRenderer, /createStreetBoard/);
  assert.match(mapRenderer, /route-direction-arrow/);
  assert.match(accessAnimator, /access-direction-arrow/);
  assert.match(componentsCss, /street-board-shell/);
  assert.match(responsiveCss, /Version 1\.7 mobile refinements/);
});
