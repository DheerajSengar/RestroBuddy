import { Router } from 'express';
import { getDb } from '../db/client.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth(['admin', 'staff']), (_req, res) => {
  const db = getDb();

  const summary = db
    .prepare(
      `SELECT
        COUNT(*) AS totalOrders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_cents ELSE 0 END), 0) AS totalRevenueCents,
        COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total_cents END), 0) AS averageOrderValueCents,
        SUM(CASE WHEN status IN ('placed', 'confirmed', 'preparing') THEN 1 ELSE 0 END) AS activeKitchenOrders
       FROM orders`,
    )
    .get() as {
    totalOrders: number;
    totalRevenueCents: number;
    averageOrderValueCents: number;
    activeKitchenOrders: number;
  };

  const topDishes = db
    .prepare(
      `SELECT item_name AS name, SUM(quantity) AS totalSold, SUM(quantity * unit_price_cents) AS revenueCents
       FROM order_items
       GROUP BY item_name
       ORDER BY totalSold DESC
       LIMIT 5`,
    )
    .all();

  const orderTypeBreakdown = db
    .prepare(
      `SELECT order_type AS orderType, COUNT(*) AS count, COALESCE(SUM(total_cents), 0) AS revenueCents
       FROM orders
       WHERE status != 'cancelled'
       GROUP BY order_type`,
    )
    .all();

  const reservationStats = db
    .prepare(
      `SELECT
        COUNT(*) AS totalReservations,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS upcomingConfirmed
       FROM reservations`,
    )
    .get();

  res.json({
    summary: {
      ...summary,
      averageOrderValueCents: Math.round(summary.averageOrderValueCents),
      estimatedWaitMinutes: 12 + summary.activeKitchenOrders * 3,
    },
    topDishes,
    orderTypeBreakdown,
    reservationStats,
  });
});

export default router;
