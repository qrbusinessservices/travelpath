/**
 * Project validator for the Coventry Navigator by Premsingh Padya.
 * It checks JSON, floor references, service-worker assets, and attribution.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requiredJson = ['data/facility.json', 'data/unit-rules.json', 'data/floor1.json', 'data/floor2.json', 'manifest.webmanifest'];
let failures = 0;

function fail(message) {
  failures += 1;
  console.error(`FAIL ${message}`);
}

function pass(message) {
  console.log(`PASS ${message}`);
}

for (const relative of requiredJson) {
  try {
    JSON.parse(fs.readFileSync(path.join(projectRoot, relative), 'utf8'));
    pass(`${relative} is valid JSON`);
  } catch (error) {
    fail(`${relative}: ${error.message}`);
  }
}

for (const floorName of ['floor1.json', 'floor2.json']) {
  const floor = JSON.parse(fs.readFileSync(path.join(projectRoot, 'data', floorName), 'utf8'));
  const ids = new Set(floor.nodes.map((node) => node.id));
  for (const [street, definition] of Object.entries(floor.streets)) {
    for (const nodeId of definition.path) {
      if (!ids.has(nodeId)) fail(`${floorName} ${street} references missing node ${nodeId}`);
    }
    for (const branch of definition.numberingBranches || []) {
      for (const nodeId of branch.path) {
        if (!ids.has(nodeId)) fail(`${floorName} ${street} branch ${branch.id} references missing node ${nodeId}`);
      }
    }
  }
  for (const walkway of floor.walkways) {
    if (!ids.has(walkway.from) || !ids.has(walkway.to)) {
      fail(`${floorName} walkway ${walkway.label} references a missing node`);
    }
  }
  pass(`${floorName} graph references checked`);
}


const facility = JSON.parse(fs.readFileSync(path.join(projectRoot, 'data/facility.json'), 'utf8'));
const accessNodes = new Set(facility.accessJourneyMap?.nodes?.map((node) => node.id) || []);
for (const point of facility.startingPoints) {
  for (const nodeId of point.motionPath || []) {
    if (!accessNodes.has(nodeId)) fail(`starting point ${point.id} references missing access-animation node ${nodeId}`);
  }
}
for (const link of facility.accessJourneyMap?.backgroundLinks || []) {
  if (!accessNodes.has(link[0]) || !accessNodes.has(link[1])) {
    fail(`access-journey background link references a missing node: ${link.join(' -> ')}`);
  }
}
pass('access-journey animation references checked');

for (const requiredFile of ['start-local-server.bat', 'start-local-server.ps1', 'scripts/static-server.mjs']) {
  if (!fs.existsSync(path.join(projectRoot, requiredFile))) fail(`local launcher is missing: ${requiredFile}`);
}
pass('local launcher files checked');

const sw = fs.readFileSync(path.join(projectRoot, 'service-worker.js'), 'utf8');
const assetMatches = [...sw.matchAll(/'\.\/(.*?)'/g)].map((match) => match[1]);
for (const asset of assetMatches) {
  if (asset === '') continue;
  const resolved = path.join(projectRoot, asset);
  if (!fs.existsSync(resolved)) fail(`service-worker asset is missing: ${asset}`);
}
pass('service-worker asset list checked');

const sourceFiles = [];
for (const directory of ['js', 'css']) {
  for (const file of fs.readdirSync(path.join(projectRoot, directory))) {
    if (/\.(js|css)$/.test(file)) sourceFiles.push(path.join(projectRoot, directory, file));
  }
}
for (const file of sourceFiles) {
  const text = fs.readFileSync(file, 'utf8');
  if (!text.includes('Premsingh Padya')) fail(`missing author attribution in ${path.relative(projectRoot, file)}`);
}
pass('source attribution checked');

if (failures > 0) {
  console.error(`\n${failures} validation failure(s).`);
  process.exit(1);
}
console.log('\nProject validation completed successfully.');
