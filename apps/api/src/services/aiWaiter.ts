import type { DatabaseSync } from 'node:sqlite';

interface MenuRow {
  id: number;
  name: string;
  description: string;
  category: string;
  price_cents: number;
  dietary_tags: string;
  spice_level: number;
  prep_minutes: number;
  in_stock: number;
}

export interface AiRecommendationResult {
  reply: string;
  recommendedItems: Array<{
    id: number;
    name: string;
    category: string;
    priceCents: number;
    reason: string;
  }>;
  source: 'openai' | 'local-engine';
}

/**
 * Recommends dishes and pairings from the live in-stock menu.
 * Uses OpenAI if OPENAI_API_KEY is configured, otherwise runs a deterministic local scoring engine.
 */
export async function getAiWaiterRecommendation(
  db: DatabaseSync,
  query: string,
  openAiApiKey?: string,
): Promise<AiRecommendationResult> {
  const rows = db
    .prepare('SELECT id, name, description, category, price_cents, dietary_tags, spice_level, prep_minutes, in_stock FROM menu_items WHERE in_stock = 1')
    .all() as unknown as MenuRow[];

  const normalized = query.toLowerCase();

  // Optional OpenAI integration if API key is provided
  if (openAiApiKey) {
    try {
      const menuContext = rows.map((r) => ({
        id: r.id,
        name: r.name,
        category: r.category,
        price: `$${(r.price_cents / 100).toFixed(2)}`,
        tags: JSON.parse(r.dietary_tags),
        spice: r.spice_level,
      }));
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiApiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are RestroBuddy AI Waiter. Respond in JSON with keys: "reply" (friendly 2-sentence recommendation) and "ids" (array of up to 3 matching menu item IDs from the provided menu).',
            },
            {
              role: 'user',
              content: `Guest request: "${query}". Menu: ${JSON.stringify(menuContext)}`,
            },
          ],
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? '{}') as {
          reply?: string;
          ids?: number[];
        };
        const picked = rows.filter((r) => parsed.ids?.includes(r.id)).slice(0, 3);
        if (picked.length > 0 && parsed.reply) {
          return {
            reply: parsed.reply,
            recommendedItems: picked.map((p) => ({
              id: p.id,
              name: p.name,
              category: p.category,
              priceCents: p.price_cents,
              reason: 'Curated by AI Waiter for your preferences',
            })),
            source: 'openai',
          };
        }
      }
    } catch {
      // Fall back to local engine
    }
  }

  // Deterministic local scoring engine
  const wantsVegan = /\bvegan\b|plant[- ]?based|dairy[- ]?free/.test(normalized);
  const wantsVeg = /\bveg(etarian)?\b/.test(normalized);
  const wantsGf = /gluten[- ]?free|\bgf\b/.test(normalized);
  const wantsSpicy = /\bspicy\b|\bhot\b|\bfiery\b/.test(normalized);
  const wantsSweet = /\bdessert\b|\bsweet\b|\bchocolate\b|\bcake\b/.test(normalized);
  const wantsDrink = /\bdrink\b|\bbeverage\b|\bpair\b|\bcoffee\b|\bfizz\b/.test(normalized);
  const wantsQuick = /\bquick\b|\bfast\b/.test(normalized);
  const budgetMatch = normalized.match(/under\s*\$?(\d+)/);
  const maxCents = budgetMatch ? Number(budgetMatch[1]) * 100 : null;

  const scored = rows
    .map((item) => {
      const tags = (JSON.parse(item.dietary_tags) as string[]).map((t) => t.toLowerCase());
      let score = 0;
      const reasons: string[] = [];

      if (wantsVegan && !tags.includes('vegan')) return { item, score: -100, reasons };
      if (wantsVeg && !tags.includes('vegetarian') && !tags.includes('vegan')) return { item, score: -100, reasons };
      if (wantsGf && !tags.includes('gluten-free')) return { item, score: -100, reasons };
      if (maxCents !== null && item.price_cents > maxCents) return { item, score: -100, reasons };

      if (wantsVegan && tags.includes('vegan')) {
        score += 5;
        reasons.push('100% Vegan');
      }
      if (wantsVeg && (tags.includes('vegetarian') || tags.includes('vegan'))) {
        score += 4;
        reasons.push('Vegetarian friendly');
      }
      if (wantsGf && tags.includes('gluten-free')) {
        score += 4;
        reasons.push('Gluten-Free');
      }
      if (wantsSpicy && item.spice_level >= 2) {
        score += 5;
        reasons.push('Bold spice profile');
      }
      if (wantsSweet && item.category === 'Desserts') {
        score += 6;
        reasons.push('Sweet finish');
      }
      if (wantsDrink && item.category === 'Drinks') {
        score += 6;
        reasons.push('Refreshing pairing');
      }
      if (wantsQuick && item.prep_minutes <= 12) {
        score += 3;
        reasons.push(`Ready in ~${item.prep_minutes}m`);
      }

      const keywords = normalized.split(/\s+/).filter((w) => w.length > 3);
      for (const kw of keywords) {
        if (item.name.toLowerCase().includes(kw) || item.description.toLowerCase().includes(kw)) {
          score += 3;
        }
      }

      if (reasons.length === 0) {
        reasons.push(`Chef's ${item.category.toLowerCase()} pick`);
      }

      return { item, score, reasons };
    })
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const reply =
    scored.length > 0
      ? `Based on your request, I recommend trying ${scored.map((s) => s.item.name).join(', ')}. Let me know if you'd like to add any of these straight to your cart!`
      : 'I could not find an exact match for all constraints, so I suggest exploring our full menu or relaxing one filter.';

  return {
    reply,
    recommendedItems: scored.map((s) => ({
      id: s.item.id,
      name: s.item.name,
      category: s.item.category,
      priceCents: s.item.price_cents,
      reason: s.reasons.join(' • '),
    })),
    source: 'local-engine',
  };
}
