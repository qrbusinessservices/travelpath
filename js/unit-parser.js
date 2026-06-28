/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * Unit validation is safety-critical for wayfinding. It is isolated and tested
 * so malformed inputs cannot quietly produce a believable route to the wrong
 * floor. Lease formats such as A0101 are normalized to the door format A101.
 */

function makeResult(overrides = {}) {
  return {
    status: 'partial',
    displayValue: '',
    normalized: '',
    message: '',
    shouldClear: false,
    corrected: false,
    unit: null,
    ...overrides
  };
}

function rangeForRow(rules, floor, row) {
  const floorRule = rules.floorRules[String(floor)];
  if (!floorRule) return null;

  // Each floor can expose a different set of row letters. This prevents the
  // Floor 2-only N and O rows from accidentally being accepted on Floor 1.
  if (Array.isArray(floorRule.allowedRows) && !floorRule.allowedRows.includes(row)) {
    return null;
  }

  return floorRule.rowOverrides[row] || {
    minimum: floorRule.defaultMinimum,
    maximum: floorRule.defaultMaximum
  };
}

export function cleanRawUnitInput(rawValue) {
  return String(rawValue ?? '')
    .toUpperCase()
    .replace(/[\s-]/g, '');
}

export function normalizeLeaseFormat(value) {
  const match = value.match(/^(DM|[A-O])0([12]\d{2})$/);
  if (!match) return { value, corrected: false };
  return {
    value: `${match[1]}${match[2]}`,
    corrected: true
  };
}

export function evaluateUnitInput(rawValue, rules, { final = false } = {}) {
  const cleaned = cleanRawUnitInput(rawValue);

  if (!cleaned) {
    return makeResult({ displayValue: '' });
  }

  if (!/^[A-Z0-9]+$/.test(cleaned)) {
    return makeResult({
      status: 'invalid',
      displayValue: '',
      shouldClear: true,
      message: 'Incorrect unit number. Use letters and numbers only.'
    });
  }

  const prefixMatch = cleaned.match(/^([A-Z]+)(\d*)$/);
  if (!prefixMatch) {
    return makeResult({
      status: 'invalid',
      displayValue: '',
      shouldClear: true,
      message: 'Incorrect unit number format.'
    });
  }

  const prefix = prefixMatch[1];
  const digits = prefixMatch[2];
  const prefixIsPotential = prefix === 'D' || prefix === 'DM' || rules.allowedRows.includes(prefix);

  if (!prefixIsPotential) {
    return makeResult({
      status: 'invalid',
      displayValue: '',
      shouldClear: true,
      message: `There is no configured ${prefix} row. Please check the unit door or lease.`
    });
  }

  if (prefix.length > 2 || (prefix.length === 2 && prefix !== 'DM')) {
    return makeResult({
      status: 'invalid',
      displayValue: '',
      shouldClear: true,
      message: 'Incorrect unit number. Use one row letter, or DM for a mini unit.'
    });
  }

  if (digits.length > 4) {
    return makeResult({
      status: 'invalid',
      displayValue: '',
      shouldClear: true,
      message: 'Incorrect unit number. Only three digits are used after the row letter; a fourth digit is allowed only for the leading zero shown on some leases.'
    });
  }

  if (digits.length === 4 && digits.charAt(0) !== '0') {
    return makeResult({
      status: 'invalid',
      displayValue: '',
      shouldClear: true,
      message: 'Incorrect unit number. A four-digit number is accepted only when the first digit is the extra lease zero, such as A0101.'
    });
  }

  if (prefix === 'D' && !digits && !final) {
    return makeResult({ displayValue: cleaned });
  }

  if (!final && digits.length < 3) {
    return makeResult({ displayValue: cleaned });
  }

  if (final && digits.length < 3) {
    return makeResult({
      status: 'invalid',
      displayValue: cleaned,
      message: 'Please enter the complete unit number, such as A101, A201, or DM101.'
    });
  }

  const leaseNormalization = normalizeLeaseFormat(cleaned);
  const normalized = leaseNormalization.value;
  const normalizedMatch = normalized.match(/^(DM|[A-O])([12]\d{2})$/);

  if (!normalizedMatch) {
    return makeResult({
      status: 'invalid',
      displayValue: cleaned,
      message: 'No unit matches this format. First-floor units use 1xx and second-floor units use 2xx.'
    });
  }

  const row = normalizedMatch[1];
  const number = Number(normalizedMatch[2]);

  if (row === 'DM') {
    const mini = rules.miniUnits;

    // Floor 2 mini units are shown on the map before the elevators, but their
    // exact identifiers have not yet been supplied. Reject DM2xx rather than
    // inventing a range and sending a guest to the wrong locker.
    if (String(number).startsWith('2')) {
      return makeResult({
        status: 'invalid',
        displayValue: normalized,
        message: rules.secondFloorMiniUnits?.message
          || 'Floor 2 DM unit numbers are not configured yet.'
      });
    }

    if (number < mini.minimum || number > mini.maximum) {
      return makeResult({
        status: 'invalid',
        displayValue: normalized,
        message: `No mini unit is configured with this number. Enter DM${mini.minimum} through DM${mini.maximum}.`
      });
    }

    const accessZone = number <= mini.outsideGateMaximum ? 'outside-gate' : 'inside-front-row';
    return makeResult({
      status: 'valid',
      displayValue: normalized,
      normalized,
      corrected: leaseNormalization.corrected,
      message: leaseNormalization.corrected
        ? `Lease format corrected to ${normalized}.`
        : '',
      unit: {
        id: normalized,
        row,
        number,
        floor: 1,
        isMini: true,
        accessZone,
        isEven: number % 2 === 0
      }
    });
  }

  const floor = Number(String(number).charAt(0));
  if (![1, 2].includes(floor)) {
    return makeResult({
      status: 'invalid',
      displayValue: normalized,
      message: 'No unit with this number is configured. Units must begin with 1 for Floor 1 or 2 for Floor 2.'
    });
  }

  const floorRule = rules.floorRules[String(floor)];
  if (Array.isArray(floorRule?.allowedRows) && !floorRule.allowedRows.includes(row)) {
    return makeResult({
      status: 'invalid',
      displayValue: normalized,
      message: `${row} Row is not configured on Floor ${floor}. Please check the unit door or lease.`
    });
  }

  const range = rangeForRow(rules, floor, row);
  if (!range || number < range.minimum || number > range.maximum) {
    const minimum = range?.minimum ?? `${floor}01`;
    const maximum = range?.maximum ?? `${floor}46`;
    return makeResult({
      status: 'invalid',
      displayValue: normalized,
      message: `No unit with this number is configured on ${row} Row. The current prototype range is ${row}${minimum} to ${row}${maximum}.`
    });
  }

  return makeResult({
    status: 'valid',
    displayValue: normalized,
    normalized,
    corrected: leaseNormalization.corrected,
    message: leaseNormalization.corrected
      ? `Lease format corrected to ${normalized}.`
      : '',
    unit: {
      id: normalized,
      row,
      number,
      floor,
      isMini: false,
      isEven: number % 2 === 0,
      range
    }
  });
}
