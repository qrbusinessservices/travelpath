/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * Floor JSON describes corridors in a human-editable form. This module converts
 * those paths into a weighted, bidirectional graph and inserts a temporary node
 * at the exact proportional position of the requested unit.
 */

import { clamp, distanceBetween, pairKey } from './utils.js';

function addDirectedEdge(graph, from, to, weight, metadata) {
  if (!graph.adjacency.has(from)) graph.adjacency.set(from, []);
  graph.adjacency.get(from).push({ to, weight, ...metadata });
}

function addUndirectedEdge(graph, from, to, metadata = {}) {
  const fromNode = graph.nodes.get(from);
  const toNode = graph.nodes.get(to);
  if (!fromNode || !toNode) {
    throw new Error(`Cannot create graph edge ${from} → ${to}: a node is missing.`);
  }

  const weight = metadata.weight ?? distanceBetween(fromNode, toNode);
  const edgeId = metadata.edgeId ?? pairKey(from, to);
  const edge = {
    id: edgeId,
    from,
    to,
    weight,
    label: metadata.label || 'Walkway',
    kind: metadata.kind || 'connector',
    street: metadata.street || null
  };

  graph.edges.push(edge);
  addDirectedEdge(graph, from, to, weight, edge);
  addDirectedEdge(graph, to, from, weight, {
    ...edge,
    from: to,
    to: from
  });
}

function addPathEdges(graph, path, metadata) {
  for (let index = 0; index < path.length - 1; index += 1) {
    const from = path[index];
    const to = path[index + 1];
    addUndirectedEdge(graph, from, to, {
      ...metadata,
      edgeId: `${metadata.kind}:${metadata.street || metadata.label}:${index}:${pairKey(from, to)}`
    });
  }
}

export function buildFloorGraph(floorData) {
  const graph = {
    floor: floorData.floor,
    floorData,
    nodes: new Map(),
    adjacency: new Map(),
    edges: []
  };

  for (const node of floorData.nodes) {
    graph.nodes.set(node.id, { ...node });
    graph.adjacency.set(node.id, []);
  }

  // Street edges are added before generic connectors. When two equal-length
  // options overlap, the street-labelled edge produces clearer directions.
  for (const [street, definition] of Object.entries(floorData.streets)) {
    const displayLabel = definition.streetName
      ? `${definition.streetName} (${street} Row)`
      : `${street} Row`;

    addPathEdges(graph, definition.path, {
      label: displayLabel,
      kind: 'street',
      street
    });
  }

  for (const walkway of floorData.walkways) {
    addUndirectedEdge(graph, walkway.from, walkway.to, {
      label: walkway.label,
      kind: 'connector'
    });
  }

  return graph;
}

function cloneGraph(source) {
  const graph = {
    floor: source.floor,
    floorData: source.floorData,
    nodes: new Map(),
    adjacency: new Map(),
    edges: source.edges.map((edge) => ({ ...edge }))
  };

  for (const [nodeId, node] of source.nodes) {
    graph.nodes.set(nodeId, { ...node });
  }
  for (const [nodeId, neighbours] of source.adjacency) {
    graph.adjacency.set(nodeId, neighbours.map((edge) => ({ ...edge })));
  }

  return graph;
}

function findPositionOnPath(graph, path, fraction) {
  const segments = [];
  let totalLength = 0;

  for (let index = 0; index < path.length - 1; index += 1) {
    const fromId = path[index];
    const toId = path[index + 1];
    const from = graph.nodes.get(fromId);
    const to = graph.nodes.get(toId);
    const length = distanceBetween(from, to);
    segments.push({ fromId, toId, from, to, length });
    totalLength += length;
  }

  const targetDistance = clamp(fraction, 0, 1) * totalLength;
  let walked = 0;

  for (const segment of segments) {
    if (walked + segment.length >= targetDistance || segment === segments.at(-1)) {
      const distanceIntoSegment = clamp(targetDistance - walked, 0, segment.length);
      const localFraction = segment.length === 0 ? 0 : distanceIntoSegment / segment.length;
      return {
        ...segment,
        localFraction,
        distanceFromSegmentStart: distanceIntoSegment,
        distanceToSegmentEnd: segment.length - distanceIntoSegment,
        x: segment.from.x + ((segment.to.x - segment.from.x) * localFraction),
        y: segment.from.y + ((segment.to.y - segment.from.y) * localFraction),
        totalLength,
        targetDistance
      };
    }
    walked += segment.length;
  }

  throw new Error('Unable to position destination on the configured street path.');
}

function attachDestinationNode(graph, unitId, position, metadata) {
  const destinationNodeId = `DESTINATION:${unitId}`;
  graph.nodes.set(destinationNodeId, {
    id: destinationNodeId,
    x: position.x,
    y: position.y,
    label: unitId,
    kind: 'destination',
    unitId
  });
  graph.adjacency.set(destinationNodeId, []);

  const connections = [
    {
      nodeId: position.fromId,
      weight: Math.max(0.01, position.distanceFromSegmentStart)
    },
    {
      nodeId: position.toId,
      weight: Math.max(0.01, position.distanceToSegmentEnd)
    }
  ];

  for (const connection of connections) {
    addUndirectedEdge(graph, connection.nodeId, destinationNodeId, {
      weight: connection.weight,
      label: metadata.label,
      kind: 'destination-link',
      street: metadata.street,
      edgeId: `destination:${unitId}:${connection.nodeId}`
    });
  }

  return destinationNodeId;
}

function resolveStreetPlacement(graph, unit, streetDefinition) {
  const branches = streetDefinition.numberingBranches || [];
  const branch = branches.find((item) => (
    unit.number >= item.minimum && unit.number <= item.maximum
  ));

  if (!branch) {
    return {
      path: streetDefinition.path,
      minimum: unit.range.minimum,
      maximum: unit.range.maximum,
      fraction: unit.range.maximum === unit.range.minimum
        ? 0
        : (unit.number - unit.range.minimum) / (unit.range.maximum - unit.range.minimum),
      branch: null
    };
  }

  // A–E use paired doors. For example, A201 and A202 are opposite one
  // another at the same walking position, so both receive the same fraction.
  const pairIndex = branch.pairedDoors
    ? Math.floor((unit.number - branch.minimum) / 2)
    : unit.number - branch.minimum;
  const positionCount = branch.pairedDoors
    ? Math.floor((branch.maximum - branch.minimum) / 2) + 1
    : (branch.maximum - branch.minimum) + 1;
  const fraction = positionCount <= 1 ? 0 : pairIndex / (positionCount - 1);

  return {
    path: branch.path,
    minimum: branch.minimum,
    maximum: branch.maximum,
    fraction,
    branch
  };
}

export function graphWithUnitDestination(baseGraph, unit) {
  const graph = cloneGraph(baseGraph);
  let path;
  let minimum;
  let maximum;
  let fraction;
  let branch = null;
  let street = unit.row;
  let accessNote = '';

  if (unit.isMini) {
    const zoneKey = unit.accessZone === 'outside-gate' ? 'outsideGate' : 'insideFrontRow';
    const miniDefinition = graph.floorData.miniUnits?.[zoneKey];
    if (!miniDefinition) {
      throw new Error(`Mini-unit route zone ${zoneKey} is not configured.`);
    }
    path = miniDefinition.path;
    minimum = miniDefinition.minimum;
    maximum = miniDefinition.maximum;
    fraction = maximum === minimum ? 0 : (unit.number - minimum) / (maximum - minimum);
    street = 'DM';
    accessNote = miniDefinition.note;
  } else {
    const streetDefinition = graph.floorData.streets[unit.row];
    if (!streetDefinition) {
      throw new Error(`${unit.row} Street is not configured on Floor ${graph.floor}.`);
    }
    const placement = resolveStreetPlacement(graph, unit, streetDefinition);
    path = placement.path;
    minimum = placement.minimum;
    maximum = placement.maximum;
    fraction = placement.fraction;
    branch = placement.branch;
  }

  const position = findPositionOnPath(graph, path, fraction);
  const streetDefinition = !unit.isMini ? graph.floorData.streets[unit.row] : null;
  const destinationLabel = unit.isMini
    ? 'Mini-unit row'
    : (streetDefinition?.streetName
      ? `${streetDefinition.streetName} (${unit.row} Row)`
      : `${unit.row} Row`);

  const destinationNodeId = attachDestinationNode(graph, unit.id, position, {
    label: destinationLabel,
    street
  });

  // DM101–DM106 are outside the secured doors, so their route begins at the
  // elevator lobby. All other Floor 1 routes begin immediately after the front
  // keypad and secured doors. Floor 2 keeps its configured elevator start.
  const startNodeId = unit.isMini && unit.accessZone === 'outside-gate'
    ? 'ELEVATOR_LOBBY'
    : graph.floorData.defaultStartNode;

  if (!graph.nodes.has(startNodeId)) {
    throw new Error(`Configured route start ${startNodeId} is missing from Floor ${graph.floor}.`);
  }

  return {
    graph,
    startNodeId,
    destinationNodeId,
    destination: {
      ...position,
      street,
      path,
      fraction: clamp(fraction, 0, 1),
      accessNote,
      branch,
      numberingModel: branch ? 'split-from-center' : 'continuous',
      streetStartNodeId: path[0],
      streetEndNodeId: path.at(-1)
    }
  };
}
