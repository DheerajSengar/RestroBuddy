import bcrypt from 'bcryptjs';
import type { DatabaseSync } from 'node:sqlite';

/**
 * Seeds initial demo users, dining tables, promo codes, rich menu items, and sample orders.
 * Safe to run multiple times (idempotent).
 */
export function seedDatabase(db: DatabaseSync): void {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    );
    const hash = bcrypt.hashSync('demo1234', 10);
    insertUser.run('Aarav Customer', 'customer@restrobuddy.dev', hash, 'customer');
    insertUser.run('Chef Vikram (KDS)', 'chef@restrobuddy.dev', hash, 'staff');
    insertUser.run('Dheeraj Admin', 'admin@restrobuddy.dev', hash, 'admin');
  }

  const tableCount = db.prepare('SELECT COUNT(*) AS count FROM dining_tables').get() as { count: number };
  if (tableCount.count === 0) {
    const insertTable = db.prepare(
      'INSERT INTO dining_tables (table_number, capacity, zone) VALUES (?, ?, ?)',
    );
    const tables: Array<[string, number, string]> = [
      ['T1', 2, 'Window'],
      ['T2', 2, 'Window'],
      ['T3', 4, 'Main Hall'],
      ['T4', 4, 'Main Hall'],
      ['T5', 6, 'Main Hall'],
      ['T6', 4, 'Patio'],
      ['T7', 6, 'Patio'],
      ['T8', 8, 'Private Lounge'],
    ];
    for (const t of tables) {
      insertTable.run(...t);
    }
  }

  const promoCount = db.prepare('SELECT COUNT(*) AS count FROM promo_codes').get() as { count: number };
  if (promoCount.count === 0) {
    const insertPromo = db.prepare(
      'INSERT INTO promo_codes (code, discount_percent, min_order_cents, active) VALUES (?, ?, ?, ?)',
    );
    insertPromo.run('WELCOME15', 15, 1500, 1);
    insertPromo.run('FEAST20', 20, 4000, 1);
  }

  const menuCount = db.prepare('SELECT COUNT(*) AS count FROM menu_items').get() as { count: number };
  if (menuCount.count === 0) {
    const insertMenu = db.prepare(`
      INSERT INTO menu_items
        (name, description, category, price_cents, image_url, dietary_tags, spice_level, prep_minutes, in_stock, modifiers_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const items = [
      {
        name: 'Truffle Burrata Flatbread',
        description: 'Wood-fired sourdough topped with creamy burrata, roasted garlic, wild arugula, and black truffle oil.',
        category: 'Starters',
        price_cents: 1450,
        image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Vegetarian'],
        spice_level: 0,
        prep_minutes: 12,
        modifiers: [
          { name: 'Gluten-Free Crust', priceCents: 250 },
          { name: 'Extra Burrata', priceCents: 350 },
        ],
      },
      {
        name: 'Crispy Calamari & Yuzu Aioli',
        description: 'Lightly dusted squid rings flash-fried with charred lemon and house yuzu-chili dipping sauce.',
        category: 'Starters',
        price_cents: 1350,
        image_url: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Pescatarian'],
        spice_level: 1,
        prep_minutes: 10,
        modifiers: [{ name: 'Extra Yuzu Aioli', priceCents: 150 }],
      },
      {
        name: 'Smoked Paneer Tikka Bowl',
        description: 'Char-grilled cottage cheese cubes, saffron basmati rice, pickled onions, and velvety makhani drizzle.',
        category: 'Mains',
        price_cents: 1790,
        image_url: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Vegetarian', 'Gluten-Free'],
        spice_level: 2,
        prep_minutes: 18,
        modifiers: [
          { name: 'Extra Paneer', priceCents: 400 },
          { name: 'Garlic Naan Side', priceCents: 300 },
        ],
      },
      {
        name: 'Fiery Nashville Hot Chicken',
        description: 'Buttermilk-brined crispy chicken thigh glazed in cayenne-maple oil, brioche bun, and dill slaw.',
        category: 'Mains',
        price_cents: 1690,
        image_url: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['High-Protein'],
        spice_level: 3,
        prep_minutes: 16,
        modifiers: [
          { name: 'Extra Crispy Fries', priceCents: 350 },
          { name: 'Cheddar Melt', priceCents: 200 },
        ],
      },
      {
        name: 'Miso Glazed Wild Salmon',
        description: 'Pan-seared Atlantic salmon with sweet white miso glaze, sesame bok choy, and forbidden black rice.',
        category: 'Mains',
        price_cents: 2450,
        image_url: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Gluten-Free', 'Pescatarian', 'High-Protein'],
        spice_level: 0,
        prep_minutes: 20,
        modifiers: [{ name: 'Extra Bok Choy', priceCents: 300 }],
      },
      {
        name: 'Harvest Quinoa & Avocado Salad',
        description: 'Tri-color quinoa, roasted sweet potato, Hass avocado, toasted pepitas, and tahini-citrus vinaigrette.',
        category: 'Salads',
        price_cents: 1490,
        image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Vegan', 'Gluten-Free'],
        spice_level: 0,
        prep_minutes: 10,
        modifiers: [{ name: 'Add Grilled Tofu', priceCents: 350 }],
      },
      {
        name: 'Matcha Tiramisu',
        description: 'Whipped mascarpone layered with ceremonial Uji matcha-soaked ladyfingers and cocoa dust.',
        category: 'Desserts',
        price_cents: 950,
        image_url: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Vegetarian'],
        spice_level: 0,
        prep_minutes: 5,
        modifiers: [],
      },
      {
        name: 'Warm Molten Chocolate Cake',
        description: '70% dark Valrhona chocolate cake with a liquid ganache center and Madagascar vanilla bean gelato.',
        category: 'Desserts',
        price_cents: 1050,
        image_url: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Vegetarian'],
        spice_level: 0,
        prep_minutes: 12,
        modifiers: [{ name: 'Extra Vanilla Gelato', priceCents: 250 }],
      },
      {
        name: 'Blood Orange & Rosemary Fizz',
        description: 'Fresh-pressed blood orange juice, rosemary simple syrup, and sparkling mineral water.',
        category: 'Drinks',
        price_cents: 650,
        image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Vegan', 'Gluten-Free'],
        spice_level: 0,
        prep_minutes: 4,
        modifiers: [],
      },
      {
        name: 'Cardamom Cold Brew Tonic',
        description: '18-hour single-origin cold brew infused with crushed green cardamom over artisanal tonic.',
        category: 'Drinks',
        price_cents: 690,
        image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80',
        dietary_tags: ['Vegan', 'Gluten-Free'],
        spice_level: 0,
        prep_minutes: 3,
        modifiers: [{ name: 'Oat Milk Splash', priceCents: 100 }],
      },
    ];

    for (const item of items) {
      insertMenu.run(
        item.name,
        item.description,
        item.category,
        item.price_cents,
        item.image_url,
        JSON.stringify(item.dietary_tags),
        item.spice_level,
        item.prep_minutes,
        1,
        JSON.stringify(item.modifiers),
      );
    }
  }

  const orderCount = db.prepare('SELECT COUNT(*) AS count FROM orders').get() as { count: number };
  if (orderCount.count === 0) {
    const insertOrder = db.prepare(`
      INSERT INTO orders
        (user_id, customer_name, order_type, table_number, delivery_address, status, subtotal_cents, discount_cents, tax_cents, total_cents, promo_code, estimated_minutes, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertOrderItem = db.prepare(`
      INSERT INTO order_items (order_id, menu_item_id, item_name, quantity, unit_price_cents, modifiers_json)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    // Order 1: Active Dine-in (preparing, with promo & modifiers)
    const o1 = insertOrder.run(
      1,
      'Aarav Mehta',
      'dine_in',
      'T3',
      null,
      'preparing',
      3940,
      591,
      301,
      3650,
      'WELCOME15',
      14,
      'Extra crispy flatbread, serve drinks first',
    );
    insertOrderItem.run(Number(o1.lastInsertRowid), 1, 'Truffle Burrata Flatbread', 1, 1450, '[]');
    insertOrderItem.run(
      Number(o1.lastInsertRowid),
      3,
      'Smoked Paneer Tikka Bowl',
      1,
      2490,
      JSON.stringify(['Extra Paneer', 'Garlic Naan Side']),
    );

    // Order 2: Ready for Pickup
    const o2 = insertOrder.run(
      null,
      'Sophia Chen',
      'pickup',
      null,
      null,
      'ready',
      2830,
      0,
      255,
      3085,
      null,
      5,
      'Extra napkins & hot sauce packet',
    );
    insertOrderItem.run(
      Number(o2.lastInsertRowid),
      4,
      'Fiery Nashville Hot Chicken',
      1,
      2040,
      JSON.stringify(['Extra Crispy Fries']),
    );
    insertOrderItem.run(
      Number(o2.lastInsertRowid),
      10,
      'Cardamom Cold Brew Tonic',
      1,
      790,
      JSON.stringify(['Oat Milk Splash']),
    );

    // Order 3: Confirmed Delivery
    const o3 = insertOrder.run(
      null,
      "Liam O'Connor",
      'delivery',
      null,
      '221B Baker Street, Apt 4B',
      'confirmed',
      5240,
      1048,
      377,
      4569,
      'FEAST20',
      24,
      'Ring doorbell twice; leave with concierge if unavailable',
    );
    insertOrderItem.run(Number(o3.lastInsertRowid), 5, 'Miso Glazed Wild Salmon', 1, 2450, '[]');
    insertOrderItem.run(
      Number(o3.lastInsertRowid),
      6,
      'Harvest Quinoa & Avocado Salad',
      1,
      1490,
      '[]',
    );
    insertOrderItem.run(
      Number(o3.lastInsertRowid),
      8,
      'Warm Molten Chocolate Cake',
      1,
      1300,
      JSON.stringify(['Extra Vanilla Gelato']),
    );

    // Order 4: Delivered Dine-in History
    const o4 = insertOrder.run(
      1,
      'Aarav Mehta',
      'dine_in',
      'T6',
      null,
      'delivered',
      2100,
      0,
      189,
      2289,
      null,
      15,
      null,
    );
    insertOrderItem.run(Number(o4.lastInsertRowid), 1, 'Truffle Burrata Flatbread', 1, 1450, '[]');
    insertOrderItem.run(
      Number(o4.lastInsertRowid),
      9,
      'Blood Orange & Rosemary Fizz',
      1,
      650,
      '[]',
    );
  }
}
