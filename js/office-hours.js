/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * A visitor's phone may be set to another time zone. Office-hour decisions are
 * therefore calculated explicitly in America/Toronto rather than trusting the
 * device's local clock.
 */

const DAY_KEYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday'
];

function getZonedParts(date, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value])
  );

  return {
    weekday: parts.weekday.toLowerCase(),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second)
  };
}

function toMinutes(timeString) {
  const [hour, minute] = timeString.split(':').map(Number);
  return (hour * 60) + minute;
}

export function getOfficeStatus(facility, date = new Date()) {
  const parts = getZonedParts(date, facility.timeZone);
  const dayKey = DAY_KEYS.find((key) => key === parts.weekday);
  const schedule = facility.officeHours[dayKey];
  const currentMinutes = (parts.hour * 60) + parts.minute;

  if (!schedule) {
    return {
      isOpen: false,
      dayKey,
      reason: 'No schedule is configured for today.',
      formattedTime: formatFacilityTime(date, facility.timeZone)
    };
  }

  const openingMinutes = toMinutes(schedule.open);
  const closingMinutes = toMinutes(schedule.close);
  const isOpen = currentMinutes >= openingMinutes && currentMinutes < closingMinutes;

  return {
    isOpen,
    dayKey,
    openingTime: schedule.open,
    closingTime: schedule.close,
    formattedOpeningTime: formatClockTime(schedule.open),
    formattedClosingTime: formatClockTime(schedule.close),
    formattedTime: formatFacilityTime(date, facility.timeZone)
  };
}

export function formatFacilityTime(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZoneName: 'short'
  }).format(date);
}

export function formatClockTime(timeString) {
  const [hour, minute] = timeString.split(':').map(Number);
  const date = new Date(2000, 0, 1, hour, minute);
  return new Intl.DateTimeFormat('en-CA', {
    hour: 'numeric',
    minute: minute === 0 ? undefined : '2-digit',
    hour12: true
  }).format(date);
}
