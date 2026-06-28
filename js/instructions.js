/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * Dijkstra returns graph nodes, but a guest needs simple spoken actions. This
 * module groups corridor edges, explains turns, describes the corrected A–E
 * centre split, and gives the correct odd/even door side.
 */

import { formatDistance } from './utils.js';

const CONNECTOR_PHRASES = {
  'Access lobby': 'through the elevator lobby access area',
  'Approach to front keypad': 'from the elevator lobby to the front keypad',
  'Secured-floor entry': 'through the secured doors into M Street',
  'Elevator-to-floor entry': 'from the elevator into the second-floor corridor',
  'Elevator-to-M approach': 'from the elevator lobby to the central M corridor',
  'Elevator 1 exit': 'from Elevator 1 into the Floor 2 lobby',
  'Elevator 2 exit': 'from Elevator 2 into the Floor 2 lobby',
  'Mini-unit area to elevator lobby': 'from the Floor 2 mini-unit area to the elevator lobby',
  'Floor 2 mini-unit area before elevators': 'along the Floor 2 mini-unit area before the elevators',
  'J-to-O lower connector': 'along the lower connector from J toward O',
  'L-to-O upper connector': 'along the upper connector from L toward O',
  'E-to-H connector': 'along the connector between E Street and H Street',
  'A-to-H connector': 'along the connector between A Street and H Street',
  'Entrance corridor': 'along the entrance corridor',
  'Entrance corridor to keypad': 'along the entrance corridor to the front keypad',
  'Bay access': 'toward the bay access corridor',
  'Loading dock access': 'toward the loading dock corridor',
  'Outside mini-unit row': 'along the mini-unit row outside the secured gate',
  'Inside mini-unit front row': 'along the mini-unit front row inside the secured doors'
};

function vector(from, to) {
  return { x: to.x - from.x, y: to.y - from.y };
}

function directionAngle(first, second) {
  const cross = (first.x * second.y) - (first.y * second.x);
  const dot = (first.x * second.x) + (first.y * second.y);
  return Math.atan2(cross, dot) * (180 / Math.PI);
}

function turnText(previousVector, nextVector) {
  if (!previousVector) return 'Start';
  const angle = directionAngle(previousVector, nextVector);
  const absolute = Math.abs(angle);
  if (absolute < 28) return 'Continue straight';
  if (absolute > 152) return 'Turn around';

  // SVG y-values increase downward, so the apparent cross-product direction is
  // reversed from a normal Cartesian coordinate system.
  return angle > 0 ? 'Turn right' : 'Turn left';
}

function streetDisplayName(graph, row) {
  const definition = graph.floorData.streets?.[row];
  return definition?.streetName
    ? `${definition.streetName} (${row} Row)`
    : `${row} Row`;
}

function friendlyCorridor(edge, graph) {
  if (edge.street) return streetDisplayName(graph, edge.street);
  return CONNECTOR_PHRASES[edge.label] || edge.label.toLowerCase();
}

function groupRouteEdges(route, graph) {
  const groups = [];

  for (const edge of route.edges) {
    const from = graph.nodes.get(edge.from);
    const to = graph.nodes.get(edge.to);
    const key = edge.street ? `street:${edge.street}` : `connector:${edge.label}`;
    const current = groups.at(-1);

    if (current && current.key === key) {
      current.to = to;
      current.toId = edge.to;
      current.distance += edge.weight;
      current.edgeIds.push(edge.id);
      current.nodeIds.push(edge.to);
    } else {
      groups.push({
        key,
        label: edge.label,
        street: edge.street,
        kind: edge.kind,
        from,
        fromId: edge.from,
        to,
        toId: edge.to,
        distance: edge.weight,
        edgeIds: [edge.id],
        nodeIds: [edge.from, edge.to]
      });
    }
  }

  return groups;
}

function instructionForGroup(group, previousGroup, index, graph) {
  const currentVector = vector(group.from, group.to);
  const previousVector = previousGroup ? vector(previousGroup.from, previousGroup.to) : null;
  const action = turnText(previousVector, currentVector);
  const corridor = friendlyCorridor(group, graph);
  const distance = formatDistance(group.distance);

  if (index === 0) {
    const startLabel = group.from?.label || 'the marked starting point';
    if (group.street) {
      return {
        action: 'Start walking',
        detail: `From ${startLabel}, enter ${corridor} and continue for about ${distance}.`
      };
    }
    return {
      action: `Start from ${startLabel}`,
      detail: `Proceed ${corridor} for about ${distance}.`
    };
  }

  if (group.street) {
    return {
      action,
      detail: `${action} into ${corridor} and continue for about ${distance}.`
    };
  }

  return {
    action,
    detail: `${action} and proceed ${corridor} for about ${distance}.`
  };
}

function branchDirection(branch) {
  return branch?.id === 'center-to-left' ? 'left' : 'right';
}

function splitRowInstruction(unit, destination, graph) {
  const branch = destination?.branch;
  if (!branch) return null;

  const direction = branchDirection(branch);
  const rowName = streetDisplayName(graph, unit.row);
  const centreName = streetDisplayName(graph, 'M');
  return {
    action: `Use the ${direction} half of ${rowName}`,
    detail: `At the central ${centreName}, turn ${direction} into ${rowName}. This half contains ${unit.row}${branch.minimum} through ${unit.row}${branch.maximum}, starting at the centre and continuing toward the ${direction} end.`
  };
}

function parityInstruction(unit, destination, graph) {
  const parity = unit.isEven ? 'even' : 'odd';

  if (unit.isMini) {
    const stackTop = unit.isEven ? unit.number - 1 : unit.number;
    const stackBottom = stackTop + 1;
    const level = unit.isEven ? 'bottom' : 'top';
    return {
      side: level,
      parity,
      text: `Mini units are stacked like box lockers instead of using odd and even aisle sides. In each DM pair, the odd number is on top and the next even number is directly below it. For example, DM${stackTop} is the top box and DM${stackBottom} is the bottom box. Unit ${unit.id} is the ${level} box in that pair.`
    };
  }

  if (destination?.branch) {
    const branch = destination.branch;
    const side = unit.isEven ? branch.evenSide : branch.oddSide;
    const direction = branchDirection(branch);
    return {
      side,
      parity,
      text: `For ${streetDisplayName(graph, unit.row)}, face away from M Street and walk toward the ${direction} end. Odd-numbered doors are on your left and even-numbered doors are on your right. Unit ${unit.id} is ${parity}, so look on your ${side}.`
    };
  }

  // Rows outside A–E keep the earlier configured start-to-end orientation until
  // their individual physical numbering is field-verified.
  const side = unit.isEven ? 'left' : 'right';
  return {
    side,
    parity,
    text: `Face from the configured start of ${streetDisplayName(graph, unit.row)} toward its end. Even-numbered units are on the left and odd-numbered units are on the right. Unit ${unit.id} is ${parity}, so look on your ${side}.`
  };
}

export function createRouteInstructions(route, graph, unit, destination) {
  const groups = groupRouteEdges(route, graph);
  const directions = groups.map((group, index) => (
    instructionForGroup(group, groups[index - 1], index, graph)
  ));

  if (unit.floor === 2) {
    directions.unshift({
      action: 'Take the elevator to Floor 2',
      detail: 'A second ground-floor keypad entry is not required for the second-floor route. Take either elevator, exit at Floor 2, note that the Floor 2 DM mini-unit area is before the elevators, and begin at the elevator lobby marker.'
    });
  } else if (!unit.isMini || unit.accessZone === 'inside-front-row') {
    directions.unshift({
      action: 'Open the secured Floor 1 doors',
      detail: 'At the front keypad immediately before the M Street secured doors, enter your five-digit access code followed by the # key. When the doors open, begin at M Street. Never type or store the code in this website.'
    });
  }

  if (unit.isMini && unit.accessZone === 'outside-gate') {
    directions.unshift({
      action: 'No secured gate entry is needed',
      detail: `${unit.id} is in the DM101–DM106 group outside the first-floor secured entrance near the elevator lobby. Mini units are stacked in top-and-bottom pairs, not odd-and-even aisle sides.`
    });
  }

  const splitInstruction = splitRowInstruction(unit, destination, graph);
  if (splitInstruction) directions.push(splitInstruction);

  const parity = parityInstruction(unit, destination, graph);
  directions.push({
    action: `Locate ${unit.id}`,
    detail: parity.text
  });

  const routeOrigin = unit.floor === 1 && !(unit.isMini && unit.accessZone === 'outside-gate')
    ? 'the front keypad and M Street secured doors'
    : 'the elevator lobby';

  return {
    directions,
    parity,
    summary: unit.isMini
      ? `${unit.id} is on the ground floor in the ${unit.accessZone === 'outside-gate' ? 'outside-gate' : 'inside-front-row'} mini-unit area. Mini units are stacked in top-and-bottom pairs instead of left-and-right odd/even aisle sides.`
      : `${unit.id} is on Floor ${unit.floor}, ${streetDisplayName(graph, unit.row)}. The route starts at ${routeOrigin}.`,
    speechText: buildSpeechText(directions, unit),
    groupedSegments: groups,
    destination
  };
}

function buildSpeechText(directions, unit) {
  const spoken = [
    `Your shortest route to unit ${unit.id} is ready.`
  ];

  for (const direction of directions) {
    spoken.push(direction.detail);
  }

  spoken.push('Please follow posted signs and remember that this prototype is not an emergency evacuation map.');
  return spoken.join(' ');
}
