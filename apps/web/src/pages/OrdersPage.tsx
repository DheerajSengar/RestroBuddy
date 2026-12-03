import {
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Radio,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCart } from '../context/CartContext';
import { formatPrice, formatTime } from '../lib/format';
import type { MenuItem, Order, OrderStatus } from '../types';

interface OrdersPageProps {
  orders: Order[];
  menuItems: MenuItem[];
  onRefresh: () => void;
  onOpenCart: () => void;
}

const FLOW_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'placed', label: 'Placed' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready' },
  { status: 'delivered', label: 'Served' },
];

type OrderFilter = 'all' | 'active' | 'completed' | 'dine_in' | 'delivery' | 'pickup';

export function OrdersPage({ orders, menuItems, onRefresh, onOpenCart }: OrdersPageProps) {
  const { addItem } = useCart();
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [search, setSearch] = useState('');

  const stats = useMemo(() => {
    const active = orders.filter((o) =>
      ['placed', 'confirmed', 'preparing', 'ready'].includes(o.status),
    );
    const totalSpent = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalCents, 0);
    const avgEta =
      active.length > 0
        ? Math.round(active.reduce((sum, o) => sum + o.estimatedMinutes, 0) / active.length)
        : 0;
    return {
      total: orders.length,
      activeCount: active.length,
      totalSpent,
      avgEta,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'active' && ['delivered', 'cancelled'].includes(o.status)) return false;
      if (filter === 'completed' && !['delivered', 'cancelled'].includes(o.status)) return false;
      if (['dine_in', 'delivery', 'pickup'].includes(filter) && o.orderType !== filter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchId = `#${o.id}`.includes(q);
        const matchCustomer = o.customerName.toLowerCase().includes(q);
        const matchDish = o.items.some((i) => i.itemName.toLowerCase().includes(q));
        if (!matchId && !matchCustomer && !matchDish) return false;
      }
      return true;
    });
  }, [orders, filter, search]);

  function handleReorder(order: Order) {
    let addedAny = false;
    for (const line of order.items) {
      const found = menuItems.find((m) => m.id === line.menuItemId && m.inStock);
      if (found) {
        for (let i = 0; i < line.quantity; i += 1) {
          addItem(found, line.modifiers);
        }
        addedAny = true;
      }
    }
    if (addedAny) {
      onOpenCart();
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-[#FCD02F] px-3 py-0.5">
            <Radio className="h-3 w-3 animate-pulse text-[#D15223]" />
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#0B0D12]">
              LIVE KITCHEN SSE SYNC
            </span>
          </div>
          <h1 className="font-display text-3xl uppercase tracking-wide text-[#FCD02F] sm:text-5xl">
            LIVE ORDER TRACKER
          </h1>
          <p className="font-mono-tech mt-1 text-xs uppercase text-stone-400">
            REAL-TIME TICKET PROGRESS, ITEMIZED RECEIPTS &amp; 1-CLICK REORDER
          </p>
        </div>

        <button
          onClick={onRefresh}
          className="font-mono-tech flex items-center gap-1.5 self-start rounded-full border border-white/25 bg-[#131722] px-4 py-2 text-xs font-bold uppercase text-[#FCD02F] transition hover:bg-[#FCD02F] hover:text-[#0B0D12] sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          REFRESH FEED
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/15 bg-[#131722] p-4 shadow-[4px_4px_0px_#FF6B35]">
          <p className="font-mono-tech text-[11px] font-bold uppercase text-stone-400">
            ACTIVE IN KITCHEN
          </p>
          <p className="font-display mt-1 text-3xl text-[#FF6B35]">{stats.activeCount}</p>
        </div>
        <div className="rounded-2xl border border-white/15 bg-[#131722] p-4 shadow-[4px_4px_0px_#FCD02F]">
          <p className="font-mono-tech text-[11px] font-bold uppercase text-stone-400">
            TOTAL ORDERS
          </p>
          <p className="font-display mt-1 text-3xl text-white">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-white/15 bg-[#131722] p-4 shadow-[4px_4px_0px_#FCD02F]">
          <p className="font-mono-tech text-[11px] font-bold uppercase text-stone-400">
            ORDER VOLUME
          </p>
          <p className="font-display mt-1 text-3xl text-[#FCD02F]">
            {formatPrice(stats.totalSpent)}
          </p>
        </div>
        <div className="rounded-2xl border border-white/15 bg-[#0D1E4A] p-4 text-white shadow-[4px_4px_0px_#FCD02F]">
          <p className="font-mono-tech text-[11px] font-bold uppercase text-[#FCD02F]">
            AVG ACTIVE ETA
          </p>
          <p className="font-display mt-1 text-3xl text-white">
            {stats.avgEta > 0 ? `${stats.avgEta} MINS` : 'NO WAIT'}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-[#131722] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'All'],
              ['active', 'Active'],
              ['completed', 'Completed'],
              ['dine_in', 'Dine-In'],
              ['pickup', 'Pickup'],
              ['delivery', 'Delivery'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`font-mono-tech rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase transition ${
                filter === id
                  ? 'bg-[#FCD02F] text-[#0B0D12]'
                  : 'border border-white/15 bg-[#0B0D12] text-stone-300 hover:border-[#FCD02F]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#FCD02F]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="SEARCH #ID, GUEST, DISH..."
            className="font-mono-tech w-full rounded-full border border-white/20 bg-[#0B0D12] py-1.5 pl-8 pr-3 text-xs uppercase text-white placeholder:text-stone-500 focus:border-[#FCD02F] focus:outline-none"
          />
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/20 bg-[#131722] p-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-stone-500" />
          <p className="font-display mt-3 text-2xl uppercase text-[#FCD02F]">NO MATCHING ORDERS</p>
          <p className="font-mono-tech mt-1 text-xs uppercase text-stone-400">
            Adjust your filter or place a new order from the menu.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const stepIndex = FLOW_STEPS.findIndex((s) => s.status === order.status);
            const progressPercent =
              stepIndex <= 0 ? 10 : Math.round((stepIndex / (FLOW_STEPS.length - 1)) * 100);

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-3xl border border-white/15 bg-[#131722] shadow-[6px_6px_0px_rgba(252,208,47,0.2)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0F131D] px-5 py-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-2xl text-[#FCD02F]">
                        ORDER #{order.id}
                      </span>
                      <span className="font-mono-tech rounded-full border border-white/20 bg-[#131722] px-2.5 py-0.5 text-[11px] font-bold uppercase text-stone-200">
                        {order.orderType.replace('_', '-')}
                        {order.tableNumber ? ` • TABLE ${order.tableNumber}` : ''}
                      </span>
                      <span
                        className={`font-mono-tech rounded-full px-3 py-0.5 text-[11px] font-bold uppercase ${
                          order.status === 'cancelled'
                            ? 'bg-red-500/20 text-red-300'
                            : order.status === 'delivered'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : order.status === 'ready'
                                ? 'bg-[#FCD02F] text-[#0B0D12]'
                                : 'bg-[#3B82F6] text-white'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="font-mono-tech text-[11px] uppercase text-stone-400">
                      GUEST: <strong className="text-white">{order.customerName}</strong> • PLACED{' '}
                      {formatTime(order.createdAt)} • EST. {order.estimatedMinutes} MINS
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-display text-2xl text-[#FF6B35]">
                        {formatPrice(order.totalCents)}
                      </p>
                      {order.promoCode && (
                        <p className="font-mono-tech text-[10px] font-bold uppercase text-emerald-400">
                          PROMO {order.promoCode} (-{formatPrice(order.discountCents)})
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => handleReorder(order)}
                      className="font-mono-tech flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0B0D12] px-3.5 py-2 text-[11px] font-bold uppercase text-[#FCD02F] transition hover:bg-[#FCD02F] hover:text-[#0B0D12]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      REORDER
                    </button>
                  </div>
                </div>

                <div className="p-5">
                  {order.status !== 'cancelled' && (
                    <div className="mb-6">
                      <div className="relative mb-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#FCD02F] transition-all duration-500"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {FLOW_STEPS.map((step, idx) => {
                          const done = idx <= stepIndex;
                          const isCurrent = idx === stepIndex;
                          const Icon =
                            idx === 0
                              ? Clock
                              : idx === 2
                                ? Utensils
                                : idx === 3
                                  ? PackageCheck
                                  : CheckCircle2;
                          return (
                            <div key={step.status} className="flex flex-col items-center text-center">
                              <div
                                className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                                  isCurrent
                                    ? 'border-[#FCD02F] bg-[#FCD02F] text-[#0B0D12] shadow-sm'
                                    : done
                                      ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                      : 'border-white/20 bg-[#0B0D12] text-stone-500'
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </div>
                              <span
                                className={`font-mono-tech mt-1.5 text-[10px] font-bold uppercase ${
                                  done ? 'text-[#FCD02F]' : 'text-stone-500'
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 md:col-span-2">
                      <div className="mb-2 flex items-center gap-1.5 border-b border-dashed border-white/15 pb-2">
                        <Receipt className="h-3.5 w-3.5 text-[#FCD02F]" />
                        <span className="font-mono-tech text-[11px] font-bold uppercase text-[#FCD02F]">
                          ITEMIZED TICKET
                        </span>
                      </div>
                      <div className="space-y-2">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-[#FCD02F]">{item.quantity}×</span>{' '}
                              <span className="font-semibold text-white">{item.itemName}</span>
                              {item.modifiers.length > 0 && (
                                <p className="font-mono-tech pl-5 text-[10px] uppercase text-stone-400">
                                  + {item.modifiers.join(', ')}
                                </p>
                              )}
                            </div>
                            <span className="font-mono-tech font-bold text-stone-200">
                              {formatPrice(item.unitPriceCents * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="font-mono-tech mt-3 space-y-1 border-t border-dashed border-white/15 pt-2.5 text-[11px] uppercase">
                        <div className="flex justify-between text-stone-400">
                          <span>Subtotal</span>
                          <span>{formatPrice(order.subtotalCents)}</span>
                        </div>
                        {order.discountCents > 0 && (
                          <div className="flex justify-between text-emerald-400">
                            <span>Discount ({order.promoCode})</span>
                            <span>-{formatPrice(order.discountCents)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-stone-400">
                          <span>Tax (9%)</span>
                          <span>{formatPrice(order.taxCents)}</span>
                        </div>
                        <div className="flex justify-between pt-1 text-xs font-bold text-white">
                          <span>Total Paid</span>
                          <span className="text-[#FF6B35]">{formatPrice(order.totalCents)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0D12] p-4">
                      <div className="space-y-3">
                        <div>
                          <p className="font-mono-tech text-[10px] font-bold uppercase text-[#FCD02F]">
                            FULFILLMENT
                          </p>
                          {order.orderType === 'delivery' && order.deliveryAddress ? (
                            <p className="font-mono-tech mt-1 flex items-start gap-1.5 text-xs text-stone-300">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6B35]" />
                              {order.deliveryAddress}
                            </p>
                          ) : order.orderType === 'dine_in' ? (
                            <p className="font-mono-tech mt-1 text-xs text-stone-300">
                              Dine-In Service — Table {order.tableNumber ?? 'Assigned'}
                            </p>
                          ) : (
                            <p className="font-mono-tech mt-1 text-xs text-stone-300">
                              Counter Pickup — Express Lane
                            </p>
                          )}
                        </div>

                        <div>
                          <p className="font-mono-tech text-[10px] font-bold uppercase text-[#FCD02F]">
                            KITCHEN NOTES
                          </p>
                          <p className="font-mono-tech mt-1 text-xs text-stone-400">
                            {order.notes || 'No special instructions.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
