export const EVENT_CATEGORIES = [
  'Music & Festivals',
  'Conferences',
  'Sports',
  'Theatre & Arts',
  'Comedy',
  'Workshops'
] as const;

export function formatEventDateUtc(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC'
  });
}

export function formatTicketPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function toDateTimeLocalUtc(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toISOString().slice(0, 16);
}
