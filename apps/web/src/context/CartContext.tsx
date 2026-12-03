import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { computeUnitPriceCents } from '../lib/format';
import type { CartItem, MenuItem } from '../types';

interface CartContextValue {
  items: CartItem[];
  tableFromQr: string | null;
  setTableFromQr: (table: string | null) => void;
  addItem: (menuItem: MenuItem, selectedModifiers?: string[]) => void;
  updateQuantity: (key: string, delta: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotalCents: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('rb_cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [tableFromQr, setTableFromQr] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('table');
  });

  useEffect(() => {
    localStorage.setItem('rb_cart', JSON.stringify(items));
  }, [items]);

  function addItem(menuItem: MenuItem, selectedModifiers: string[] = []) {
    const sorted = [...selectedModifiers].sort();
    const key = `${menuItem.id}::${sorted.join('|')}`;
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { key, menuItem, quantity: 1, selectedModifiers: sorted }];
    });
  }

  function updateQuantity(key: string, delta: number) {
    setItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0),
    );
  }

  function clearCart() {
    setItems([]);
  }

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalCents = items.reduce(
    (sum, i) =>
      sum + computeUnitPriceCents(i.menuItem.priceCents, i.menuItem.modifiers, i.selectedModifiers) * i.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        items,
        tableFromQr,
        setTableFromQr,
        addItem,
        updateQuantity,
        clearCart,
        totalItems,
        subtotalCents,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
