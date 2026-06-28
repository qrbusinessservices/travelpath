/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * Only harmless interface preferences and recent unit searches are saved. The
 * guest's name and access code are intentionally never written to localStorage.
 */

import { safeJsonParse } from './utils.js';

const PREFIX = 'premsingh-coventry-navigator';
const KEYS = {
  preferences: `${PREFIX}:preferences`,
  recentUnits: `${PREFIX}:recent-units`
};

const DEFAULT_PREFERENCES = {
  audioEnabled: true,
  highContrast: false,
  largeText: false
};

export function readPreferences() {
  const stored = safeJsonParse(localStorage.getItem(KEYS.preferences), {});
  return { ...DEFAULT_PREFERENCES, ...stored };
}

export function savePreferences(preferences) {
  localStorage.setItem(KEYS.preferences, JSON.stringify({
    audioEnabled: Boolean(preferences.audioEnabled),
    highContrast: Boolean(preferences.highContrast),
    largeText: Boolean(preferences.largeText)
  }));
}

export function readRecentUnits() {
  const units = safeJsonParse(localStorage.getItem(KEYS.recentUnits), []);
  return Array.isArray(units) ? units.filter((unit) => typeof unit === 'string').slice(0, 6) : [];
}

export function rememberUnit(unitId) {
  const next = [unitId, ...readRecentUnits().filter((item) => item !== unitId)].slice(0, 6);
  localStorage.setItem(KEYS.recentUnits, JSON.stringify(next));
  return next;
}

export function clearRecentUnits() {
  localStorage.removeItem(KEYS.recentUnits);
}
