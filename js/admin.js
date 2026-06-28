/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * GitHub Pages cannot directly edit JSON files. This inspector therefore checks
 * the most common configuration mistakes and explains what must be field-tested
 * before a new floor plan is published.
 */

import { buildFloorGraph } from './graph-builder.js';
import { escapeHtml } from './utils.js';

async function loadJson(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return response.json();
}

function validateFloor(floor) {
  const messages = [];
  const ids = new Set();
  let valid = true;

  for (const node of floor.nodes) {
    if (ids.has(node.id)) {
      valid = false;
      messages.push(`FAIL Floor ${floor.floor}: duplicate node ${node.id}.`);
    }
    ids.add(node.id);
  }

  for (const [street, definition] of Object.entries(floor.streets)) {
    if (definition.path.length < 2) {
      valid = false;
      messages.push(`FAIL Floor ${floor.floor}: ${street} Street needs at least two path nodes.`);
    }
    for (const nodeId of definition.path) {
      if (!ids.has(nodeId)) {
        valid = false;
        messages.push(`FAIL Floor ${floor.floor}: ${street} Street references missing node ${nodeId}.`);
      }
    }
  }

  for (const walkway of floor.walkways) {
    if (!ids.has(walkway.from) || !ids.has(walkway.to)) {
      valid = false;
      messages.push(`FAIL Floor ${floor.floor}: walkway ${walkway.label} references a missing node.`);
    }
  }

  try {
    const graph = buildFloorGraph(floor);
    if (!graph.nodes.has(floor.defaultStartNode)) {
      valid = false;
      messages.push(`FAIL Floor ${floor.floor}: default start node is missing.`);
    }
  } catch (error) {
    valid = false;
    messages.push(`FAIL Floor ${floor.floor}: ${error.message}`);
  }

  if (valid) messages.push(`PASS Floor ${floor.floor}: graph references are internally consistent.`);
  return { valid, messages };
}

function renderMetrics(facility, rules, floors) {
  const nodes = floors.reduce((sum, floor) => sum + floor.nodes.length, 0);
  const streets = floors.reduce((sum, floor) => sum + Object.keys(floor.streets).length, 0);
  const starts = facility.startingPoints.length;
  const examples = rules.acceptedExamples.length;
  document.getElementById('metrics').innerHTML = [
    ['Graph nodes', nodes],
    ['Street definitions', streets],
    ['Starting points', starts],
    ['Validation examples', examples]
  ].map(([label, value]) => `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`).join('');
}

function renderFacility(facility) {
  const address = `${facility.address.street}, ${facility.address.city}, ${facility.address.province} ${facility.address.postalCode}`;
  document.getElementById('facilityDetails').innerHTML = `
    <div><dt>Name</dt><dd>${escapeHtml(facility.facilityName)}</dd></div>
    <div><dt>Address</dt><dd>${escapeHtml(address)}</dd></div>
    <div><dt>Time zone</dt><dd>${escapeHtml(facility.timeZone)}</dd></div>
    <div><dt>Author</dt><dd>Premsingh Padya</dd></div>
  `;
}

function renderUnitRules(rules) {
  const rows = Object.entries(rules.floorRules).map(([floor, rule]) => `
    <tr>
      <td>Floor ${floor}</td>
      <td>${rule.defaultMinimum}</td>
      <td>${rule.defaultMaximum}</td>
      <td>${Object.keys(rule.rowOverrides).join(', ') || 'None'}</td>
    </tr>
  `).join('');
  document.getElementById('unitRulesTable').innerHTML = `
    <table>
      <thead><tr><th>Floor</th><th>Default min</th><th>Default max</th><th>Overrides</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderFloors(floors) {
  document.getElementById('floorTables').innerHTML = floors.map((floor) => `
    <h3>${escapeHtml(floor.displayName)}</h3>
    <table>
      <thead><tr><th>Street</th><th>Path nodes</th><th>Description</th></tr></thead>
      <tbody>
        ${Object.entries(floor.streets).map(([street, definition]) => `
          <tr><td>${street}${definition.streetName ? ` — ${escapeHtml(definition.streetName)}` : ''}</td><td>${definition.path.length}</td><td>${escapeHtml(definition.description)}</td></tr>
        `).join('')}
      </tbody>
    </table>
  `).join('');
}

async function start() {
  try {
    const [facility, rules, floor1, floor2] = await Promise.all([
      loadJson('./data/facility.json'),
      loadJson('./data/unit-rules.json'),
      loadJson('./data/floor1.json'),
      loadJson('./data/floor2.json')
    ]);
    const floors = [floor1, floor2];
    const results = floors.map(validateFloor);
    const allValid = results.every((result) => result.valid);

    renderMetrics(facility, rules, floors);
    renderFacility(facility);
    renderUnitRules(rules);
    renderFloors(floors);

    const output = document.getElementById('validationOutput');
    output.className = `validation-output ${allValid ? 'pass' : 'fail'}`;
    output.textContent = results.flatMap((result) => result.messages).join('\n');
  } catch (error) {
    const output = document.getElementById('validationOutput');
    output.className = 'validation-output fail';
    output.textContent = `FAIL ${error.message}`;
  }
}

start();
