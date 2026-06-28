/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * The floor map is drawn from the same graph used by Dijkstra's algorithm. This
 * keeps the visual route and calculated route synchronized. Version 1.2 adds
 * split-row highlighting and range labels so A–E visibly restart at M Street.
 */

import { createSvgElement, pairKey } from './utils.js';

function selectDisplayEdges(graph) {
  const byPair = new Map();

  for (const edge of graph.edges) {
    const key = pairKey(edge.from, edge.to);
    const current = byPair.get(key);
    if (!current || (current.kind !== 'street' && edge.kind === 'street')) {
      byPair.set(key, edge);
    }
  }

  return [...byPair.values()];
}

function lineForEdge(edge, graph, className) {
  const from = graph.nodes.get(edge.from);
  const to = graph.nodes.get(edge.to);
  return createSvgElement('line', {
    x1: from.x,
    y1: from.y,
    x2: to.x,
    y2: to.y,
    class: className,
    'data-edge': pairKey(edge.from, edge.to)
  });
}

function createText(x, y, text, className = 'map-label', anchor = 'middle') {
  const label = createSvgElement('text', {
    x,
    y,
    class: className,
    'text-anchor': anchor
  });
  label.textContent = text;
  return label;
}

function createStreetBoard(point, street, definition, active, graph) {
  const shortName = (definition.streetName || `${street} Row`)
    .replace(/\s+(Street|Road|Avenue|Parkway|Boulevard)$/i, '');
  const nameWidth = Math.min(156, Math.max(62, shortName.length * 7.1));
  const boardWidth = 38 + nameWidth + 16;
  const boardHeight = 32;
  const rightLimit = graph.floorData.viewBox.width - 24;
  const leftLimit = 24;
  let x = point.x + 12;
  if (x + boardWidth > rightLimit) x = point.x - boardWidth - 12;
  if (x < leftLimit) x = leftLimit;
  const y = Math.max(28, point.y - 40);

  const group = createSvgElement('g', {
    class: `street-board${active ? ' active' : ''}`,
    transform: `translate(${x} ${y})`,
    'data-street': street
  });
  group.append(
    createSvgElement('rect', {
      x: 0, y: 0, width: boardWidth, height: boardHeight, rx: 8,
      class: 'street-board-shell'
    }),
    createSvgElement('rect', {
      x: 0, y: 0, width: 38, height: boardHeight, rx: 8,
      class: 'street-board-letter-panel'
    }),
    createText(19, 22, street, 'street-board-letter', 'middle'),
    createText(47, 21, shortName, 'street-board-name', 'start')
  );
  return group;
}

function calculateStreetLabelPoint(street, graph) {
  const definition = graph.floorData.streets[street];

  // The signboard is fixed at the physical numbering start of the row. Split
  // rows begin at M; continuous rows begin at the first node in their path.
  const numberedStartNode = definition.numberingBranches?.[0]?.path?.[0];
  const startNodeId = numberedStartNode || definition.path[0];
  const startNode = graph.nodes.get(startNodeId);
  return { x: startNode.x, y: startNode.y, nodeId: startNodeId };
}

function pathFromRoute(route, graph) {
  return route.nodeIds.map((nodeId, index) => {
    const node = graph.nodes.get(nodeId);
    if (!node) throw new Error(`Route node ${nodeId} is missing from the map.`);
    return `${index === 0 ? 'M' : 'L'} ${node.x} ${node.y}`;
  }).join(' ');
}

function addMapDefinitions(svg) {
  const defs = createSvgElement('defs');

  const backgroundGradient = createSvgElement('linearGradient', {
    id: 'floorBackgroundGradient', x1: '0%', y1: '0%', x2: '100%', y2: '100%'
  });
  backgroundGradient.append(
    createSvgElement('stop', { offset: '0%', 'stop-color': '#ffffff' }),
    createSvgElement('stop', { offset: '55%', 'stop-color': '#f8f9fb' }),
    createSvgElement('stop', { offset: '100%', 'stop-color': '#fff1f3' })
  );

  const routeGradient = createSvgElement('linearGradient', {
    id: 'floorRouteGradient', x1: '0%', y1: '0%', x2: '100%', y2: '100%'
  });
  routeGradient.append(
    createSvgElement('stop', { offset: '0%', 'stop-color': '#850011' }),
    createSvgElement('stop', { offset: '52%', 'stop-color': '#e00022' }),
    createSvgElement('stop', { offset: '100%', 'stop-color': '#b58a3a' })
  );

  const glow = createSvgElement('filter', {
    id: 'floorRouteGlow', x: '-40%', y: '-40%', width: '180%', height: '180%'
  });
  glow.append(createSvgElement('feGaussianBlur', { stdDeviation: '5', result: 'blur' }));
  const merge = createSvgElement('feMerge');
  merge.append(
    createSvgElement('feMergeNode', { in: 'blur' }),
    createSvgElement('feMergeNode', { in: 'SourceGraphic' })
  );
  glow.append(merge);

  defs.append(backgroundGradient, routeGradient, glow);
  svg.append(defs);
}

export class MapRenderer {
  constructor(svgElement, viewportElement) {
    this.svg = svgElement;
    this.viewport = viewportElement;
    this.lastGraph = null;
    this.lastRoute = null;
    this.lastDestinationNodeId = null;
  }

  render(graph, route, destinationNodeId, unit, destinationInfo = null) {
    this.lastGraph = graph;
    this.lastRoute = route;
    this.lastDestinationNodeId = destinationNodeId;

    const width = graph.floorData.viewBox.width;
    const height = graph.floorData.viewBox.height;
    this.svg.replaceChildren();
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const title = createSvgElement('title', { id: 'mapTitle' });
    title.textContent = `Shortest route to ${unit.id} on Floor ${unit.floor}`;
    const description = createSvgElement('desc', { id: 'mapDescription' });
    description.textContent = `Animated corridor route from the correct access starting point to ${unit.id}. The required half-row is highlighted.`;
    this.svg.append(title, description);
    addMapDefinitions(this.svg);

    // A floor boundary visually separates the routing diagram from the grid.
    this.svg.append(createSvgElement('rect', {
      x: 22,
      y: 20,
      width: width - 44,
      height: height - 40,
      rx: 34,
      class: 'floor-map-surface'
    }));

    const baseGroup = createSvgElement('g', { class: 'base-floor-graph' });
    const highlightGroup = createSvgElement('g', { class: 'target-street-highlight' });
    const routeGroup = createSvgElement('g', { class: 'calculated-route' });
    const waypointGroup = createSvgElement('g', { class: 'route-waypoints' });
    const labelGroup = createSvgElement('g', { class: 'floor-labels' });
    const nodeGroup = createSvgElement('g', { class: 'important-nodes' });

    // A–E are split at M Street. Only the half that contains the requested
    // number is highlighted, so the animation shows the guest which direction
    // to take from the centre instead of lighting the entire row.
    const targetPath = destinationInfo?.path || graph.floorData.streets[unit.row]?.path || [];
    const targetPairs = new Set();
    for (let index = 0; index < targetPath.length - 1; index += 1) {
      targetPairs.add(pairKey(targetPath[index], targetPath[index + 1]));
    }

    for (const edge of selectDisplayEdges(graph)) {
      const isTargetStreet = !unit.isMini
        && edge.street === unit.row
        && targetPairs.has(pairKey(edge.from, edge.to));
      const className = edge.kind === 'street' ? 'map-edge' : 'map-edge connector';
      baseGroup.append(lineForEdge(edge, graph, className));
      if (isTargetStreet) {
        highlightGroup.append(lineForEdge(edge, graph, 'map-edge target-street'));
      }
    }

    const routeD = pathFromRoute(route, graph);
    routeGroup.append(
      createSvgElement('path', { d: routeD, class: 'map-route-glow' }),
      createSvgElement('path', { id: 'calculatedRoutePath', d: routeD, class: 'map-route-path' })
    );

    // Small sequential dots reinforce every intersection used by the algorithm.
    route.nodeIds.slice(1, -1).forEach((nodeId, index) => {
      const node = graph.nodes.get(nodeId);
      if (!node) return;
      waypointGroup.append(createSvgElement('circle', {
        cx: node.x,
        cy: node.y,
        r: 5,
        class: 'route-waypoint',
        style: `--waypoint-delay:${index * 90}ms`
      }));
    });

    for (const [street, definition] of Object.entries(graph.floorData.streets)) {
      const point = calculateStreetLabelPoint(street, graph);
      const isActive = !unit.isMini && street === unit.row;
      labelGroup.append(createStreetBoard(point, street, definition, isActive, graph));
    }

    if (destinationInfo?.branch && targetPath.length >= 2) {
      const branchStart = graph.nodes.get(targetPath[0]);
      const branchEnd = graph.nodes.get(targetPath.at(-1));
      const arrow = destinationInfo.branch.id === 'center-to-left' ? '←' : '→';
      const rangeText = `${unit.row}${destinationInfo.branch.minimum}–${unit.row}${destinationInfo.branch.maximum} ${arrow}`;
      labelGroup.append(createText(
        (branchStart.x + branchEnd.x) / 2,
        ((branchStart.y + branchEnd.y) / 2) + 24,
        rangeText,
        'map-label branch-range'
      ));
      nodeGroup.append(createSvgElement('circle', {
        cx: branchStart.x,
        cy: branchStart.y,
        r: 8,
        class: 'branch-origin'
      }));
      labelGroup.append(createText(branchStart.x, branchStart.y + 28, 'START FROM M', 'map-label small branch-start-label'));
    }

    for (const landmark of graph.floorData.landmarks) {
      const node = graph.nodes.get(landmark.node);
      if (!node) continue;
      labelGroup.append(createText(node.x, node.y + 28, landmark.label, 'map-label small'));
    }

    const routeStartNodeId = route.nodeIds[0];
    const startNode = graph.nodes.get(routeStartNodeId);
    if (startNode) {
      nodeGroup.append(createSvgElement('circle', {
        cx: startNode.x,
        cy: startNode.y,
        r: 12,
        class: 'map-node start'
      }));
      labelGroup.append(createText(startNode.x, startNode.y - 20, 'YOU START HERE', 'map-label small start-label'));
    }

    const destination = graph.nodes.get(destinationNodeId);
    if (destination) {
      nodeGroup.append(
        createSvgElement('circle', {
          cx: destination.x,
          cy: destination.y,
          r: 20,
          class: 'destination-pulse'
        }),
        createSvgElement('circle', {
          cx: destination.x,
          cy: destination.y,
          r: 13,
          class: 'map-node destination'
        })
      );
      labelGroup.append(createText(destination.x, destination.y - 22, unit.id, 'map-label destination-label'));
    }

    // SVG motion keeps the marker and repeated chevrons on the exact graph
    // path. The chevrons make the direction readable even before the marker
    // reaches the next turn.
    const motionDuration = Math.max(5, route.nodeIds.length * 0.72);
    const traveller = createSvgElement('circle', { r: 9, class: 'route-traveller' });
    traveller.append(createSvgElement('animateMotion', {
      dur: `${motionDuration}s`,
      repeatCount: 'indefinite',
      rotate: 'auto',
      path: routeD
    }));
    routeGroup.append(traveller);

    for (let index = 0; index < 3; index += 1) {
      const arrow = createSvgElement('polygon', {
        points: '-10,-7 10,0 -10,7 -4,0',
        class: 'route-direction-arrow'
      });
      arrow.append(createSvgElement('animateMotion', {
        dur: `${motionDuration}s`,
        begin: `-${((motionDuration / 3) * index).toFixed(2)}s`,
        repeatCount: 'indefinite',
        rotate: 'auto',
        path: routeD
      }));
      routeGroup.append(arrow);
    }

    this.svg.append(baseGroup, highlightGroup, routeGroup, waypointGroup, nodeGroup, labelGroup);
    this.fit();
  }

  fit() {
    this.viewport.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    this.svg.style.transform = 'scale(1)';
    this.svg.style.transformOrigin = 'center center';
  }
}
