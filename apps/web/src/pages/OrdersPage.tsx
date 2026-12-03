import { CheckCircle2, Clock, PackageCheck, RefreshCw, Utensils } from 'lucide-react';
import { formatPrice, formatTime } from '../lib/format';
import type { Order, OrderStatus } from '../types';

interface OrdersPageProps {
  orders: Order[];
  onRefresh: () => void;
}

const FLOW_STEPS: OrderStatus[] = ['placed', 'confirmed', 'preparing', 'ready', 'delivered'];

export function OrdersPage({ orders, onRefresh }: OrdersPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Live Order Tracker</h1>
          <p className="text-sm text-stone-500">
            Real-time kitchen progress synced via Server-Sent Events (SSE).
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-stone-500">
          No orders yet. Add dishes from the Menu to place your first order!
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const stepIndex = FLOW_STEPS.indexOf(order.status);
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-stone-900">Order #{order.id}</span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-amber-800">
                        {order.orderType.replace('_', '-')}
                        {order.tableNumber ? ` • ${order.tableNumber}` : ''}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          order.status === 'cancelled'
                            ? 'bg-red-100 text-red-700'
                            : order.status === 'delivered'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {order.customerName} • Placed at {formatTime(order.createdAt)} • Est.{' '}
                      {order.estimatedMinutes} mins
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-stone-900">{formatPrice(order.totalCents)}</p>
                    {order.promoCode && (
                      <p className="text-xs font-medium text-emerald-700">
                        Promo {order.promoCode} (-{formatPrice(order.discountCents)})
                      </p>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                {order.status !== 'cancelled' && (
                  <div className="my-4 grid grid-cols-5 gap-2">
                    {FLOW_STEPS.map((step, idx) => {
                      const done = idx <= stepIndex;
                      const Icon =
                        idx === 0
                          ? Clock
                          : idx === 2
                            ? Utensils
                            : idx === 3
                              ? PackageCheck
                              : CheckCircle2;
                      return (
                        <div key={step} className="flex flex-col items-center text-center">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                              done
                                ? 'bg-amber-600 text-white'
                                : 'bg-stone-100 text-stone-400'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <span
                            className={`mt-1 text-[11px] font-medium capitalize ${
                              done ? 'text-stone-900' : 'text-stone-400'
                            }`}
                          >
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-1.5 rounded-xl bg-stone-50 p-3 text-xs">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-stone-700">
                      <span>
                        <strong>{item.quantity}×</strong> {item.itemName}
                        {item.modifiers.length > 0 && (
                          <span className="text-stone-500"> ({item.modifiers.join(', ')})</span>
                        )}
                      </span>
                      <span className="font-medium">
                        {formatPrice(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>
                  ))}
                  {order.notes && (
                    <p className="border-t border-stone-200 pt-1.5 text-stone-500">
                      Note: {order.notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
