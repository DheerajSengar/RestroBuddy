import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { addSseClient, broadcastEvent } from '../services/realtime.js';

const router = Router();

const createOrderSchema = z.object({
  customerName: z.string().min(2).max(80),
  orderType: z.enum(['dine_in', 'delivery', 'pickup']),
  tableNumber: z.string().max(20).optional().nullable(),
  deliveryAddress: z.string().max(250).optional().nullable(),
  promoCode: z.string().max(30).optional().nullable(),
  notes: z.string().max(300).optional().nullable(),
  items: z
    .array(
      z.object({
        menuItemId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
        modifiers: z.array(z.string()).default([]),
      }),
    )
    .min(1),
});

const statusSchema = z.object({
  status: z.enum(['placed', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled']),
});

interface OrderRow {
  id: number;
  user_id: number | null;
  customer_name: string;
  order_type: 'dine_in' | 'delivery' | 'pickup';
  table_number: string | null;
  delivery_address: string | null;
  status: string;
  subtotal_cents: number;
  discount_cents: number;
  tax_cents: number;
  total_cents: number;
  promo_code: string | null;
  estimated_minutes: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface OrderItemRow {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name: string;
  quantity: number;
  unit_price_cents: number;
  modifiers_json: string;
}

function hydrateOrders(orderRows: OrderRow[]) {
  const db = getDb();
  const stmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  return orderRows.map((o) => {
    const items = stmt.all(o.id) as unknown as OrderItemRow[];
    return {
      id: o.id,
      userId: o.user_id,
      customerName: o.customer_name,
      orderType: o.order_type,
      tableNumber: o.table_number,
      deliveryAddress: o.delivery_address,
      status: o.status,
      subtotalCents: o.subtotal_cents,
      discountCents: o.discount_cents,
      taxCents: o.tax_cents,
      totalCents: o.total_cents,
      promoCode: o.promo_code,
      estimatedMinutes: o.estimated_minutes,
      notes: o.notes,
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      items: items.map((i) => ({
        id: i.id,
        menuItemId: i.menu_item_id,
        itemName: i.item_name,
        quantity: i.quantity,
        unitPriceCents: i.unit_price_cents,
        modifiers: JSON.parse(i.modifiers_json) as string[],
      })),
    };
  });
}

router.get('/stream', (_req, res) => {
  addSseClient(res);
});

router.get('/', optionalAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const scope = req.query.scope;

  let rows: OrderRow[];
  if (scope === 'all' && req.user && (req.user.role === 'admin' || req.user.role === 'staff')) {
    rows = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 100').all() as unknown as OrderRow[];
  } else if (req.user) {
    rows = db
      .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 50')
      .all(req.user.id) as unknown as OrderRow[];
  } else {
    rows = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 20').all() as unknown as OrderRow[];
  }

  res.json({ orders: hydrateOrders(rows) });
});

router.post('/', optionalAuth, (req: AuthenticatedRequest, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order payload', details: parsed.error.flatten() });
    return;
  }

  const d = parsed.data;
  if (d.orderType === 'dine_in' && !d.tableNumber) {
    res.status(400).json({ error: 'Table number is required for dine-in orders' });
    return;
  }
  if (d.orderType === 'delivery' && !d.deliveryAddress) {
    res.status(400).json({ error: 'Delivery address is required for delivery orders' });
    return;
  }

  const db = getDb();
  const menuStmt = db.prepare('SELECT id, name, price_cents, prep_minutes, in_stock, modifiers_json FROM menu_items WHERE id = ?');

  let subtotalCents = 0;
  let maxPrep = 10;
  const resolvedItems: Array<{
    menuItemId: number;
    itemName: string;
    quantity: number;
    unitPriceCents: number;
    modifiers: string[];
  }> = [];

  for (const item of d.items) {
    const row = menuStmt.get(item.menuItemId) as
      | {
          id: number;
          name: string;
          price_cents: number;
          prep_minutes: number;
          in_stock: number;
          modifiers_json: string;
        }
      | undefined;

    if (!row) {
      res.status(400).json({ error: `Menu item #${item.menuItemId} does not exist` });
      return;
    }
    if (!row.in_stock) {
      res.status(409).json({ error: `${row.name} is currently out of stock` });
      return;
    }

    const availableMods = JSON.parse(row.modifiers_json) as Array<{ name: string; priceCents: number }>;
    let modExtra = 0;
    for (const modName of item.modifiers) {
      const found = availableMods.find((m) => m.name === modName);
      if (found) modExtra += found.priceCents;
    }

    const unitPriceCents = row.price_cents + modExtra;
    subtotalCents += unitPriceCents * item.quantity;
    if (row.prep_minutes > maxPrep) maxPrep = row.prep_minutes;

    resolvedItems.push({
      menuItemId: row.id,
      itemName: row.name,
      quantity: item.quantity,
      unitPriceCents,
      modifiers: item.modifiers,
    });
  }

  let discountCents = 0;
  let appliedPromo: string | null = null;
  if (d.promoCode) {
    const promo = db
      .prepare('SELECT code, discount_percent, min_order_cents, active FROM promo_codes WHERE code = ?')
      .get(d.promoCode.toUpperCase()) as
      | { code: string; discount_percent: number; min_order_cents: number; active: number }
      | undefined;
    if (!promo || !promo.active) {
      res.status(400).json({ error: 'Invalid or inactive promo code' });
      return;
    }
    if (subtotalCents < promo.min_order_cents) {
      res.status(400).json({
        error: `Promo ${promo.code} requires a minimum order of $${(promo.min_order_cents / 100).toFixed(2)}`,
      });
      return;
    }
    discountCents = Math.round((subtotalCents * promo.discount_percent) / 100);
    appliedPromo = promo.code;
  }

  // Dynamic prep-time estimation based on active kitchen queue
  const activeQueue = db
    .prepare("SELECT COUNT(*) AS count FROM orders WHERE status IN ('placed', 'confirmed', 'preparing')")
    .get() as { count: number };
  const estimatedMinutes = maxPrep + activeQueue.count * 3;

  const taxableCents = Math.max(0, subtotalCents - discountCents);
  const taxCents = Math.round(taxableCents * 0.09);
  const totalCents = taxableCents + taxCents;

  const orderResult = db
    .prepare(
      `INSERT INTO orders
        (user_id, customer_name, order_type, table_number, delivery_address, status, subtotal_cents, discount_cents, tax_cents, total_cents, promo_code, estimated_minutes, notes)
       VALUES (?, ?, ?, ?, ?, 'placed', ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      req.user?.id ?? null,
      d.customerName,
      d.orderType,
      d.tableNumber ?? null,
      d.deliveryAddress ?? null,
      subtotalCents,
      discountCents,
      taxCents,
      totalCents,
      appliedPromo,
      estimatedMinutes,
      d.notes ?? null,
    );

  const orderId = Number(orderResult.lastInsertRowid);
  const itemInsert = db.prepare(
    'INSERT INTO order_items (order_id, menu_item_id, item_name, quantity, unit_price_cents, modifiers_json) VALUES (?, ?, ?, ?, ?, ?)',
  );
  for (const r of resolvedItems) {
    itemInsert.run(orderId, r.menuItemId, r.itemName, r.quantity, r.unitPriceCents, JSON.stringify(r.modifiers));
  }

  const createdRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as unknown as OrderRow;
  const [hydrated] = hydrateOrders([createdRow]);
  broadcastEvent('order.created', hydrated);
  res.status(201).json({ order: hydrated });
});

router.patch('/:id/status', requireAuth(['staff', 'admin']), (req, res) => {
  const id = Number(req.params.id);
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  const db = getDb();
  const result = db
    .prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .run(parsed.data.status, id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const updatedRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as unknown as OrderRow;
  const [hydrated] = hydrateOrders([updatedRow]);
  broadcastEvent('order.updated', hydrated);
  res.json({ order: hydrated });
});

export default router;
