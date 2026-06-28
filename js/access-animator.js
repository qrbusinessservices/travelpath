/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * Guests often understand a moving visual faster than a paragraph. This module
 * turns the selected entry workflow (office, bay, elevator lobby, or loading
 * dock) into a small animated access map. The drawing is intentionally a
 * simplified orientation guide, not an architectural or emergency plan.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

function textElement(x, y, text, className) {
  const element = svgElement('text', { x, y, class: className });
  element.textContent = text;
  return element;
}

function nodeMap(configuration) {
  return new Map(configuration.nodes.map((node) => [node.id, node]));
}

function pathFromNodeIds(ids, nodes) {
  return ids.map((id, index) => {
    const node = nodes.get(id);
    if (!node) throw new Error(`Access animation node ${id} is not configured.`);
    return `${index === 0 ? 'M' : 'L'} ${node.x} ${node.y}`;
  }).join(' ');
}

export class AccessJourneyAnimator {
  constructor(svgElement, captionElement, legendElement) {
    this.svg = svgElement;
    this.caption = captionElement;
    this.legend = legendElement;
  }

  render(configuration, startingPoint) {
    if (!configuration || !startingPoint?.motionPath?.length) return;

    const nodes = nodeMap(configuration);
    const activeNodeIds = new Set(startingPoint.motionPath);
    const width = configuration.viewBox.width;
    const height = configuration.viewBox.height;

    this.svg.replaceChildren();
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const title = svgElement('title', { id: 'accessMotionTitle' });
    title.textContent = `Animated entry journey from ${startingPoint.title}`;
    const description = svgElement('desc', { id: 'accessMotionDescription' });
    description.textContent = startingPoint.motionMessage;
    this.svg.append(title, description);

    // Gradients and glow make the motion path visible against the rich dark map.
    const defs = svgElement('defs');
    const mapGradient = svgElement('linearGradient', {
      id: 'accessMapGradient', x1: '0%', y1: '0%', x2: '100%', y2: '100%'
    });
    mapGradient.append(
      Object.assign(svgElement('stop', { offset: '0%', 'stop-color': '#181b20' })),
      Object.assign(svgElement('stop', { offset: '58%', 'stop-color': '#2a2e35' })),
      Object.assign(svgElement('stop', { offset: '100%', 'stop-color': '#3b2025' }))
    );

    const routeGradient = svgElement('linearGradient', {
      id: 'accessRouteGradient', x1: '0%', y1: '0%', x2: '100%', y2: '0%'
    });
    routeGradient.append(
      svgElement('stop', { offset: '0%', 'stop-color': '#f5d590' }),
      svgElement('stop', { offset: '55%', 'stop-color': '#ff4659' }),
      svgElement('stop', { offset: '100%', 'stop-color': '#ffffff' })
    );

    const glow = svgElement('filter', { id: 'accessGlow', x: '-40%', y: '-40%', width: '180%', height: '180%' });
    glow.append(svgElement('feGaussianBlur', { stdDeviation: '5', result: 'blur' }));
    const merge = svgElement('feMerge');
    merge.append(svgElement('feMergeNode', { in: 'blur' }), svgElement('feMergeNode', { in: 'SourceGraphic' }));
    glow.append(merge);
    defs.append(mapGradient, routeGradient, glow);
    this.svg.append(defs);

    this.svg.append(svgElement('rect', {
      x: 8, y: 8, width: width - 16, height: height - 16, rx: 28,
      class: 'access-map-background'
    }));

    // These zones help the guest connect the diagram to the real facility areas.
    const zones = svgElement('g', { class: 'access-zones' });
    zones.append(
      svgElement('rect', { x: 35, y: 38, width: 445, height: 125, rx: 20, class: 'access-zone loading-zone' }),
      textElement(58, 62, 'SIDE GATE & LOADING AREA', 'access-zone-label'),
      svgElement('rect', { x: 55, y: 235, width: 520, height: 130, rx: 20, class: 'access-zone front-zone' }),
      textElement(78, 260, 'FRONT OFFICE & BAY', 'access-zone-label'),
      svgElement('rect', { x: 600, y: 130, width: 270, height: 235, rx: 20, class: 'access-zone lobby-zone' }),
      textElement(625, 156, 'ELEVATOR LOBBY & FLOOR ACCESS', 'access-zone-label')
    );
    this.svg.append(zones);

    const baseLinks = svgElement('g', { class: 'access-background-links' });
    for (const [fromId, toId] of configuration.backgroundLinks) {
      const from = nodes.get(fromId);
      const to = nodes.get(toId);
      if (!from || !to) continue;
      baseLinks.append(svgElement('line', {
        x1: from.x, y1: from.y, x2: to.x, y2: to.y, class: 'access-base-link'
      }));
    }
    this.svg.append(baseLinks);

    const routeD = pathFromNodeIds(startingPoint.motionPath, nodes);
    const routeGlow = svgElement('path', { d: routeD, class: 'access-route-glow' });
    const routePath = svgElement('path', {
      id: 'accessMotionPath', d: routeD, class: 'access-route-path'
    });
    this.svg.append(routeGlow, routePath);

    const nodeGroup = svgElement('g', { class: 'access-motion-nodes' });
    for (const node of configuration.nodes) {
      const active = activeNodeIds.has(node.id);
      const group = svgElement('g', {
        class: `access-motion-node${active ? ' active' : ''}`,
        transform: `translate(${node.x} ${node.y})`
      });
      group.append(
        svgElement('circle', { r: active ? 22 : 17, class: 'access-node-circle' }),
        textElement(0, 6, node.icon, 'access-node-icon'),
        textElement(0, 42, node.label, 'access-node-label')
      );
      nodeGroup.append(group);
    }
    this.svg.append(nodeGroup);

    // The moving marker and repeated arrows make the direction obvious even
    // when the guest first looks at the map midway through the animation.
    const motionDuration = Math.max(5, startingPoint.motionPath.length * 1.15);
    const traveller = svgElement('circle', { r: 10, class: 'access-traveller' });
    const animateMotion = svgElement('animateMotion', {
      dur: `${motionDuration}s`,
      repeatCount: 'indefinite',
      rotate: 'auto'
    });
    const motionPath = svgElement('mpath');
    motionPath.setAttribute('href', '#accessMotionPath');
    motionPath.setAttributeNS(XLINK_NS, 'xlink:href', '#accessMotionPath');
    animateMotion.append(motionPath);
    traveller.append(animateMotion);
    this.svg.append(traveller);

    for (let index = 0; index < 3; index += 1) {
      const arrow = svgElement('polygon', {
        points: '-11,-7 11,0 -11,7 -4,0',
        class: 'access-direction-arrow'
      });
      const arrowMotion = svgElement('animateMotion', {
        dur: `${motionDuration}s`,
        begin: `-${((motionDuration / 3) * index).toFixed(2)}s`,
        repeatCount: 'indefinite',
        rotate: 'auto'
      });
      const arrowPath = svgElement('mpath');
      arrowPath.setAttribute('href', '#accessMotionPath');
      arrowPath.setAttributeNS(XLINK_NS, 'xlink:href', '#accessMotionPath');
      arrowMotion.append(arrowPath);
      arrow.append(arrowMotion);
      this.svg.append(arrow);
    }

    this.caption.textContent = startingPoint.motionMessage;
    this.renderLegend(startingPoint, nodes);
  }

  renderLegend(startingPoint, nodes) {
    this.legend.replaceChildren();
    startingPoint.motionPath.forEach((nodeId, index) => {
      const node = nodes.get(nodeId);
      if (!node) return;
      const item = document.createElement('li');
      item.innerHTML = `<span>${index + 1}</span><strong>${node.label}</strong>`;
      this.legend.append(item);
    });
  }
}
