import type { DatabaseSync } from 'node:sqlite';

/**
 * Initializes all relational tables and indexes for RestroBuddy.
 */
export function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('customer', 'staff', 'admin')) DEFAULT 'customer',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
      image_url TEXT NOT NULL,
      dietary_tags TEXT NOT NULL DEFAULT '[]',
      spice_level INTEGER NOT NULL DEFAULT 0 CHECK (spice_level BETWEEN 0 AND 3),
      prep_minutes INTEGER NOT NULL DEFAULT 15,
      in_stock INTEGER NOT NULL DEFAULT 1,
      modifiers_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS dining_tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_number TEXT NOT NULL UNIQUE,
      capacity INTEGER NOT NULL CHECK (capacity > 0),
      zone TEXT NOT NULL DEFAULT 'Main Hall'
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      code TEXT PRIMARY KEY,
      discount_percent INTEGER NOT NULL CHECK (discount_percent BETWEEN 1 AND 90),
      min_order_cents INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      order_type TEXT NOT NULL CHECK (order_type IN ('dine_in', 'delivery', 'pickup')),
      table_number TEXT,
      delivery_address TEXT,
      status TEXT NOT NULL CHECK (status IN ('placed', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled')) DEFAULT 'placed',
      subtotal_cents INTEGER NOT NULL,
      discount_cents INTEGER NOT NULL DEFAULT 0,
      tax_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      promo_code TEXT,
      estimated_minutes INTEGER NOT NULL DEFAULT 20,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
      item_name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price_cents INTEGER NOT NULL,
      modifiers_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      party_size INTEGER NOT NULL CHECK (party_size > 0),
      table_id INTEGER NOT NULL REFERENCES dining_tables(id),
      reservation_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('confirmed', 'seated', 'completed', 'cancelled')) DEFAULT 'confirmed',
      special_requests TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_reservations_slot ON reservations(reservation_date, time_slot, table_id);
  `);
}
