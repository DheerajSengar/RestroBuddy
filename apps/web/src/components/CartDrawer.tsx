import { Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../lib/api';
import { computeUnitPriceCents, formatPrice } from '../lib/format';
import type { Order } from '../types';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onOrderPlaced: (order: Order) => void;
}

export function CartDrawer({ open, onClose, onOrderPlaced }: CartDrawerProps) {
  const { user } = useAuth();
  const { items, tableFromQr, updateQuantity, clearCart, subtotalCents } = useCart();

  const [orderType, setOrderType] = useState<'dine_in' | 'delivery' | 'pickup'>('dine_in');
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [tableNumber, setTableNumber] = useState(tableFromQr ?? 'T3');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (tableFromQr) {
      setTableNumber(tableFromQr);
      setOrderType('dine_in');
    }
  }, [tableFromQr]);

  useEffect(() => {
    if (user?.name && !customerName) {
      setCustomerName(user.name);
    }
  }, [user, customerName]);

  if (!open) return null;

  const estimatedTax = Math.round(subtotalCents * 0.09);

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim() || user?.name || 'Guest',
        orderType,
        tableNumber: orderType === 'dine_in' ? tableNumber : null,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress : null,
        promoCode: promoCode.trim() ? promoCode.trim().toUpperCase() : null,
        notes: notes.trim() || null,
        items: items.map((i) => ({
          menuItemId: i.menuItem.id,
          quantity: i.quantity,
          modifiers: i.selectedModifiers,
        })),
      };

      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      clearCart();
      onOrderPlaced(res.order);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#131722] text-[#F5F2EB] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/15 px-5 py-4">
          <h2 className="font-display text-2xl uppercase tracking-wide text-[#FCD02F]">YOUR ORDER</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="py-16 text-center text-stone-400">
              <p className="text-sm font-medium text-stone-200">Your cart is empty.</p>
              <p className="mt-1 text-xs">Add dishes from the menu to start your order.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const unitCents = computeUnitPriceCents(
                  item.menuItem.priceCents,
                  item.menuItem.modifiers,
                  item.selectedModifiers,
                );
                return (
                  <div
                    key={item.key}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/15 bg-[#0B0D12] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{item.menuItem.name}</p>
                      {item.selectedModifiers.length > 0 && (
                        <p className="mt-0.5 text-xs text-stone-400">
                          + {item.selectedModifiers.join(', ')}
                        </p>
                      )}
                      <p className="mt-1 text-xs font-bold text-[#FF6B35]">
                        {formatPrice(unitCents * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateQuantity(item.key, -1)}
                        className="rounded-md border border-white/20 p-1 text-stone-300 hover:bg-white/10"
                      >
                        {item.quantity === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                      </button>
                      <span className="w-5 text-center text-xs font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.key, 1)}
                        className="rounded-md border border-white/20 p-1 text-stone-300 hover:bg-white/10"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              <form id="checkout-form" onSubmit={handleCheckout} className="mt-5 space-y-3 border-t border-white/15 pt-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-300">Order Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['dine_in', 'pickup', 'delivery'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setOrderType(t)}
                        className={`rounded-lg border py-1.5 text-xs font-semibold capitalize transition ${
                          orderType === t
                            ? 'border-[#FCD02F] bg-[#FCD02F] text-[#0B0D12]'
                            : 'border-white/20 bg-[#0B0D12] text-stone-300 hover:border-white/40'
                        }`}
                      >
                        {t.replace('_', '-')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-300">Your Name</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={user?.name ?? 'Guest Name'}
                    className="w-full rounded-lg border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
                  />
                </div>

                {orderType === 'dine_in' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-300">Table Number</label>
                    <input
                      type="text"
                      required
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="e.g. T3"
                      className="w-full rounded-lg border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
                    />
                  </div>
                )}

                {orderType === 'delivery' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-300">Delivery Address</label>
                    <input
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="221B Baker Street, Apt 4"
                      className="w-full rounded-lg border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-medium text-stone-300">
                    <Tag className="h-3.5 w-3.5 text-[#FCD02F]" />
                    Promo Code <span className="text-stone-500">(WELCOME15 / FEAST20)</span>
                  </label>
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="WELCOME15"
                    className="w-full rounded-lg border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm uppercase text-white focus:border-[#FCD02F] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-300">Kitchen Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Allergies, extra napkins, spice preference..."
                    className="w-full rounded-lg border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
                  />
                </div>
              </form>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/15 bg-[#0B0D12] p-5">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-stone-400">
                <span>Subtotal</span>
                <span>{formatPrice(subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Estimated Tax (9%)</span>
                <span>{formatPrice(estimatedTax)}</span>
              </div>
              <div className="flex justify-between pt-1 text-base font-bold text-white">
                <span>Estimated Total</span>
                <span className="text-[#FCD02F]">{formatPrice(subtotalCents + estimatedTax)}</span>
              </div>
            </div>

            {error && <p className="mt-2 text-xs font-medium text-red-400">{error}</p>}

            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="font-display mt-4 w-full rounded-full bg-[#FCD02F] py-3 text-base uppercase tracking-wider text-[#0B0D12] shadow-sm transition hover:bg-[#FF6B35] hover:text-white disabled:opacity-50"
            >
              {submitting ? 'SENDING TO KITCHEN...' : 'PLACE ORDER'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
