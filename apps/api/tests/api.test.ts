import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { closeDb } from '../src/db/client.js';
import { createApp } from '../src/index.js';

let server: Server;
let baseUrl = '';
let adminToken = '';

before(async () => {
  closeDb();
  const app = createApp(':memory:');
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      if (addr && typeof addr !== 'string') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  closeDb();
});

describe('RestroBuddy API', () => {
  it('returns health status and seeded menu items', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);

    const menuRes = await fetch(`${baseUrl}/api/menu`);
    assert.equal(menuRes.status, 200);
    const menuData = (await menuRes.json()) as { items: Array<{ id: number; name: string }> };
    assert.ok(menuData.items.length >= 10);
  });

  it('authenticates seeded admin account', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@restrobuddy.dev', password: 'demo1234' }),
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { token: string; user: { role: string } };
    assert.equal(data.user.role, 'admin');
    adminToken = data.token;
  });

  it('places an order with promo code and updates status via KDS', async () => {
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Test Diner',
        orderType: 'dine_in',
        tableNumber: 'T2',
        promoCode: 'WELCOME15',
        items: [{ menuItemId: 3, quantity: 1, modifiers: ['Extra Paneer'] }],
      }),
    });
    assert.equal(orderRes.status, 201);
    const { order } = (await orderRes.json()) as {
      order: { id: number; discountCents: number; status: string };
    };
    assert.ok(order.discountCents > 0);
    assert.equal(order.status, 'placed');

    const statusRes = await fetch(`${baseUrl}/api/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'preparing' }),
    });
    assert.equal(statusRes.status, 200);
    const updated = (await statusRes.json()) as { order: { status: string } };
    assert.equal(updated.order.status, 'preparing');
  });

  it('prevents double-booking the same table and time slot', async () => {
    const payload = {
      customerName: 'Maya',
      customerEmail: 'maya@example.com',
      partySize: 2,
      tableId: 1,
      reservationDate: '2026-12-20',
      timeSlot: '19:30',
    };
    const first = await fetch(`${baseUrl}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(first.status, 201);

    const second = await fetch(`${baseUrl}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(second.status, 409);
  });

  it('returns AI waiter recommendations', async () => {
    const res = await fetch(`${baseUrl}/api/ai/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'vegan gluten-free' }),
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { recommendedItems: unknown[] };
    assert.ok(data.recommendedItems.length > 0);
  });
});
