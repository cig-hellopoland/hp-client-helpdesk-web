const warsawFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Warsaw',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const minutePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const zonedPattern = /(?:Z|[+-]\d{2}:\d{2})$/;
const oneDay = 24 * 60 * 60 * 1000;

function warsawMinute(date) {
  const fields = {};
  warsawFormatter.formatToParts(date).forEach(({ type, value }) => {
    fields[type] = value;
  });
  const {
    year, month, day, hour, minute,
  } = fields;
  return `${year.padStart(4, '0')}-${month}-${day}T${hour}:${minute}`;
}

export function promotionDateOptions(value) {
  if (!minutePattern.test(value)) return [];
  const wallTime = new Date(`${value}Z`);
  if (Number.isNaN(wallTime.getTime()) || wallTime.toISOString().slice(0, 16) !== value) return [];

  const timestamp = wallTime.getTime();
  // The surrounding days capture the offsets on both sides of a Warsaw clock change.
  const offsets = [timestamp - oneDay, timestamp + oneDay].map((probe) => {
    const formatted = warsawMinute(new Date(probe));
    return Date.parse(`${formatted}Z`) - probe;
  });
  return Array.from(new Set(offsets))
    .map(offset => timestamp - offset)
    .filter(candidate => warsawMinute(new Date(candidate)) === value)
    .sort((a, b) => a - b);
}

export function promotionDateToPayload(value) {
  const options = promotionDateOptions(value);
  return options.length ? new Date(options[options.length - 1]).toISOString() : null;
}

export function formatPromotionDate(value) {
  if (!value) return '-';
  if (!zonedPattern.test(value)) return String(value).replace('T', ' ').slice(0, 16);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : warsawMinute(date).replace('T', ' ');
}
