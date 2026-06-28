/** Tests written for the Premsingh Padya Coventry Navigator prototype. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { evaluateUnitInput } from '../js/unit-parser.js';

const rules = JSON.parse(fs.readFileSync(new URL('../data/unit-rules.json', import.meta.url)));

test('accepts a normal first-floor unit', () => {
  const result = evaluateUnitInput('a101', rules, { final: true });
  assert.equal(result.status, 'valid');
  assert.equal(result.normalized, 'A101');
  assert.equal(result.unit.floor, 1);
});

test('accepts a second-floor unit and detects Floor 2', () => {
  const result = evaluateUnitInput('A201', rules, { final: true });
  assert.equal(result.status, 'valid');
  assert.equal(result.unit.floor, 2);
});

test('normalizes the extra zero used on a lease document', () => {
  const result = evaluateUnitInput('A0101', rules, { final: true });
  assert.equal(result.status, 'valid');
  assert.equal(result.normalized, 'A101');
  assert.equal(result.corrected, true);
});

test('rejects a long incorrect unit immediately', () => {
  const result = evaluateUnitInput('A123232', rules, { final: false });
  assert.equal(result.status, 'invalid');
  assert.equal(result.shouldClear, true);
});

test('accepts only configured mini units', () => {
  assert.equal(evaluateUnitInput('DM106', rules, { final: true }).unit.accessZone, 'outside-gate');
  assert.equal(evaluateUnitInput('DM107', rules, { final: true }).unit.accessZone, 'inside-front-row');
  assert.equal(evaluateUnitInput('DM114', rules, { final: true }).status, 'invalid');
});

test('enforces the K-street end override', () => {
  assert.equal(evaluateUnitInput('K145', rules, { final: true }).status, 'valid');
  assert.equal(evaluateUnitInput('K146', rules, { final: true }).status, 'invalid');
});


test('accepts Floor 2-only N and O rows but rejects them on Floor 1', () => {
  assert.equal(evaluateUnitInput('N223', rules, { final: true }).status, 'valid');
  assert.equal(evaluateUnitInput('O246', rules, { final: true }).status, 'valid');
  assert.equal(evaluateUnitInput('N101', rules, { final: true }).status, 'invalid');
  assert.equal(evaluateUnitInput('O101', rules, { final: true }).status, 'invalid');
});

test('limits Floor 2 J row to J201 through J213', () => {
  assert.equal(evaluateUnitInput('J201', rules, { final: true }).status, 'valid');
  assert.equal(evaluateUnitInput('J213', rules, { final: true }).status, 'valid');
  assert.equal(evaluateUnitInput('J214', rules, { final: true }).status, 'invalid');
});

test('does not guess the Floor 2 DM unit range', () => {
  const result = evaluateUnitInput('DM201', rules, { final: true });
  assert.equal(result.status, 'invalid');
  assert.match(result.message, /before the elevators/i);
  assert.match(result.message, /exact unit-number range/i);
});
