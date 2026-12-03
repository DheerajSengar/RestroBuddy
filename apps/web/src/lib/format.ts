/**
 * Formats an integer cent amount into USD currency string.
 */
export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * Computes unit price in cents including selected modifiers.
 */
export function computeUnitPriceCents(
  baseCents: number,
  availableModifiers: Array<{ name: string; priceCents: number }>,
  selectedModifiers: string[],
): number {
  const extra = selectedModifiers.reduce((sum, name) => {
    const found = availableModifiers.find((m) => m.name === name);
    return sum + (found ? found.priceCents : 0);
  }, 0);
  return baseCents + extra;
}

/**
 * Formats ISO/SQLite timestamp to a readable local time.
 */
export function formatTime(iso: string): string {
  const date = new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
