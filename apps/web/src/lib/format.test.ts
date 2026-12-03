import { describe, expect, it } from 'vitest';
import { computeUnitPriceCents, formatPrice } from './format';

describe('format helpers', () => {
  it('formats cents to USD currency string', () => {
    expect(formatPrice(1450)).toBe('$14.50');
    expect(formatPrice(0)).toBe('$0.00');
  });

  it('computes unit price including selected modifiers', () => {
    const mods = [
      { name: 'Extra Paneer', priceCents: 400 },
      { name: 'Garlic Naan Side', priceCents: 300 },
    ];
    expect(computeUnitPriceCents(1790, mods, ['Extra Paneer'])).toBe(2190);
    expect(computeUnitPriceCents(1790, mods, ['Extra Paneer', 'Garlic Naan Side'])).toBe(2490);
  });
});
