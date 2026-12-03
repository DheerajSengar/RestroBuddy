import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { requireAuth } from '../middleware/auth.js';
import { broadcastEvent } from '../services/realtime.js';

const router = Router();

interface MenuRow {
  id: number;
  name: string;
  description: string;
  category: string;
  price_cents: number;
  image_url: string;
  dietary_tags: string;
  spice_level: number;
  prep_minutes: number;
  in_stock: number;
  modifiers_json: string;
}

function serializeMenuItem(row: MenuRow) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    priceCents: row.price_cents,
    imageUrl: row.image_url,
    dietaryTags: JSON.parse(row.dietary_tags) as string[],
    spiceLevel: row.spice_level,
    prepMinutes: row.prep_minutes,
    inStock: Boolean(row.in_stock),
    modifiers: JSON.parse(row.modifiers_json) as Array<{ name: string; priceCents: number }>,
  };
}

const menuInputSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().min(5).max(500),
  category: z.string().min(2).max(60),
  priceCents: z.number().int().min(50),
  imageUrl: z.string().url().optional(),
  dietaryTags: z.array(z.string()).default([]),
  spiceLevel: z.number().int().min(0).max(3).default(0),
  prepMinutes: z.number().int().min(1).max(120).default(15),
  inStock: z.boolean().default(true),
  modifiers: z
    .array(z.object({ name: z.string().min(1), priceCents: z.number().int().min(0) }))
    .default([]),
});

router.get('/', (req, res) => {
  const db = getDb();
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const search = typeof req.query.search === 'string' ? req.query.search.toLowerCase() : '';
  const dietary = typeof req.query.dietary === 'string' ? req.query.dietary.toLowerCase() : '';

  const rows = db.prepare('SELECT * FROM menu_items ORDER BY category, id').all() as unknown as MenuRow[];
  const items = rows.map(serializeMenuItem).filter((item) => {
    if (category && category !== 'All' && item.category !== category) return false;
    if (
      search &&
      !item.name.toLowerCase().includes(search) &&
      !item.description.toLowerCase().includes(search)
    ) {
      return false;
    }
    if (dietary && !item.dietaryTags.some((t) => t.toLowerCase() === dietary)) return false;
    return true;
  });

  res.json({ items });
});

router.post('/', requireAuth(['admin']), (req, res) => {
  const parsed = menuInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid menu item payload', details: parsed.error.flatten() });
    return;
  }

  const d = parsed.data;
  const fallbackImage =
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO menu_items
        (name, description, category, price_cents, image_url, dietary_tags, spice_level, prep_minutes, in_stock, modifiers_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      d.name,
      d.description,
      d.category,
      d.priceCents,
      d.imageUrl ?? fallbackImage,
      JSON.stringify(d.dietaryTags),
      d.spiceLevel,
      d.prepMinutes,
      d.inStock ? 1 : 0,
      JSON.stringify(d.modifiers),
    );

  const created = db
    .prepare('SELECT * FROM menu_items WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as unknown as MenuRow;
  const serialized = serializeMenuItem(created);
  broadcastEvent('menu.updated', serialized);
  res.status(201).json({ item: serialized });
});

router.patch('/:id', requireAuth(['admin', 'staff']), (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as MenuRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Menu item not found' });
    return;
  }

  const partialSchema = menuInputSchema.partial();
  const parsed = partialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload', details: parsed.error.flatten() });
    return;
  }

  const d = parsed.data;
  db.prepare(
    `UPDATE menu_items SET
      name = ?, description = ?, category = ?, price_cents = ?, image_url = ?,
      dietary_tags = ?, spice_level = ?, prep_minutes = ?, in_stock = ?, modifiers_json = ?
     WHERE id = ?`,
  ).run(
    d.name ?? existing.name,
    d.description ?? existing.description,
    d.category ?? existing.category,
    d.priceCents ?? existing.price_cents,
    d.imageUrl ?? existing.image_url,
    d.dietaryTags ? JSON.stringify(d.dietaryTags) : existing.dietary_tags,
    d.spiceLevel ?? existing.spice_level,
    d.prepMinutes ?? existing.prep_minutes,
    d.inStock !== undefined ? (d.inStock ? 1 : 0) : existing.in_stock,
    d.modifiers ? JSON.stringify(d.modifiers) : existing.modifiers_json,
    id,
  );

  const updated = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as unknown as MenuRow;
  const serialized = serializeMenuItem(updated);
  broadcastEvent('menu.updated', serialized);
  res.json({ item: serialized });
});

router.delete('/:id', requireAuth(['admin']), (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const result = db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Menu item not found' });
    return;
  }
  broadcastEvent('menu.updated', { id, deleted: true });
  res.json({ deleted: true });
});

export default router;
