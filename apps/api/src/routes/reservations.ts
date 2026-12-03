import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { broadcastEvent } from '../services/realtime.js';

const router = Router();

const TIME_SLOTS = ['12:00', '13:30', '18:00', '19:30', '21:00'];

const createReservationSchema = z.object({
  customerName: z.string().min(2).max(80),
  customerEmail: z.string().email(),
  partySize: z.number().int().min(1).max(12),
  tableId: z.number().int().positive(),
  reservationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().min(4).max(10),
  specialRequests: z.string().max(300).optional().nullable(),
});

const statusSchema = z.object({
  status: z.enum(['confirmed', 'seated', 'completed', 'cancelled']),
});

router.get('/availability', (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().slice(0, 10);
  const timeSlot = typeof req.query.timeSlot === 'string' ? req.query.timeSlot : '19:30';
  const partySize = Number(req.query.partySize ?? 2);

  const db = getDb();
  const tables = db.prepare('SELECT id, table_number, capacity, zone FROM dining_tables ORDER BY id').all() as Array<{
    id: number;
    table_number: string;
    capacity: number;
    zone: string;
  }>;

  const booked = db
    .prepare(
      "SELECT table_id FROM reservations WHERE reservation_date = ? AND time_slot = ? AND status != 'cancelled'",
    )
    .all(date, timeSlot) as Array<{ table_id: number }>;

  const bookedSet = new Set(booked.map((b) => b.table_id));

  res.json({
    date,
    timeSlot,
    timeSlots: TIME_SLOTS,
    tables: tables.map((t) => ({
      id: t.id,
      tableNumber: t.table_number,
      capacity: t.capacity,
      zone: t.zone,
      available: !bookedSet.has(t.id) && t.capacity >= partySize,
      isBooked: bookedSet.has(t.id),
    })),
  });
});

router.get('/', optionalAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  let rows: unknown[];
  if (req.user && (req.user.role === 'admin' || req.user.role === 'staff')) {
    rows = db
      .prepare(
        `SELECT r.*, t.table_number, t.zone
         FROM reservations r
         JOIN dining_tables t ON t.id = r.table_id
         ORDER BY r.reservation_date DESC, r.time_slot DESC`,
      )
      .all();
  } else if (req.user) {
    rows = db
      .prepare(
        `SELECT r.*, t.table_number, t.zone
         FROM reservations r
         JOIN dining_tables t ON t.id = r.table_id
         WHERE r.user_id = ? OR r.customer_email = ?
         ORDER BY r.reservation_date DESC, r.time_slot DESC`,
      )
      .all(req.user.id, req.user.email);
  } else {
    rows = [];
  }

  res.json({ reservations: rows });
});

router.post('/', optionalAuth, (req: AuthenticatedRequest, res) => {
  const parsed = createReservationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reservation data', details: parsed.error.flatten() });
    return;
  }

  const d = parsed.data;
  const db = getDb();

  const table = db
    .prepare('SELECT id, table_number, capacity FROM dining_tables WHERE id = ?')
    .get(d.tableId) as { id: number; table_number: string; capacity: number } | undefined;
  if (!table) {
    res.status(404).json({ error: 'Selected table does not exist' });
    return;
  }
  if (d.partySize > table.capacity) {
    res.status(400).json({
      error: `Table ${table.table_number} seats at most ${table.capacity} guests`,
    });
    return;
  }

  const conflict = db
    .prepare(
      "SELECT id FROM reservations WHERE table_id = ? AND reservation_date = ? AND time_slot = ? AND status != 'cancelled'",
    )
    .get(d.tableId, d.reservationDate, d.timeSlot);
  if (conflict) {
    res.status(409).json({ error: `Table ${table.table_number} is already booked for ${d.timeSlot}` });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO reservations
        (user_id, customer_name, customer_email, party_size, table_id, reservation_date, time_slot, status, special_requests)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)`,
    )
    .run(
      req.user?.id ?? null,
      d.customerName,
      d.customerEmail.toLowerCase(),
      d.partySize,
      d.tableId,
      d.reservationDate,
      d.timeSlot,
      d.specialRequests ?? null,
    );

  const created = db
    .prepare(
      `SELECT r.*, t.table_number, t.zone
       FROM reservations r
       JOIN dining_tables t ON t.id = r.table_id
       WHERE r.id = ?`,
    )
    .get(Number(result.lastInsertRowid));

  broadcastEvent('reservation.updated', created);
  res.status(201).json({ reservation: created });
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
    .prepare('UPDATE reservations SET status = ? WHERE id = ?')
    .run(parsed.data.status, id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Reservation not found' });
    return;
  }

  const updated = db
    .prepare(
      `SELECT r.*, t.table_number, t.zone
       FROM reservations r
       JOIN dining_tables t ON t.id = r.table_id
       WHERE r.id = ?`,
    )
    .get(id);

  broadcastEvent('reservation.updated', updated);
  res.json({ reservation: updated });
});

export default router;
