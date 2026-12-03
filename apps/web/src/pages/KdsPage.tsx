import { ArrowRight, ChefHat, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { formatTime } from '../lib/format';
import type { Order, OrderStatus } from '../types';

interface KdsPageProps {
  realtimeVersion: number;
}

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  placed: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'delivered',
};

export function KdsPage({ realtimeVersion }: KdsPageProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAllOrders() {
    try {
      const res = await apiRequest<{ orders: Order[] }>('/api/orders?scope=all');
      setOrders(res.orders);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load kitchen queue');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAllOrders();
  }, [realtimeVersion]);

  async function advanceOrder(orderId: number, status: OrderStatus) {
    await apiRequest(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAllOrders();
  }

  const activeOrders = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-amber-400">
            <ChefHat className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-stone-900">Kitchen Display System (KDS)</h1>
            <p className="text-sm text-stone-500">
              {activeOrders.length} active ticket{activeOrders.length === 1 ? '' : 's'} in queue
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-2xl bg-stone-200" />
          ))}
        </div>
      ) : activeOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-stone-500">
          Kitchen is all caught up! New incoming orders will appear automatically.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeOrders.map((order) => {
            const next = NEXT_STATUS[order.status];
            return (
              <div
                key={order.id}
                className="flex flex-col justify-between rounded-2xl border-2 border-stone-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <div>
                      <span className="text-lg font-extrabold text-stone-900">#{order.id}</span>
                      <span className="ml-2 rounded-md bg-stone-100 px-2 py-0.5 text-xs font-semibold uppercase text-stone-700">
                        {order.orderType.replace('_', '-')}
                        {order.tableNumber ? ` (${order.tableNumber})` : ''}
                      </span>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-medium text-stone-500">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTime(order.createdAt)}
                    </span>
                  </div>

                  <ul className="my-3 space-y-2">
                    {order.items.map((item) => (
                      <li key={item.id} className="text-sm text-stone-800">
                        <span className="font-bold text-amber-700">{item.quantity}×</span> {item.itemName}
                        {item.modifiers.length > 0 && (
                          <p className="pl-5 text-xs text-stone-500">+ {item.modifiers.join(', ')}</p>
                        )}
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <div className="mb-3 rounded-lg bg-amber-50 p-2 text-xs font-medium text-amber-900">
                      Note: {order.notes}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold uppercase text-sky-800">
                    {order.status}
                  </span>
                  {next && (
                    <button
                      onClick={() => void advanceOrder(order.id, next)}
                      className="flex items-center gap-1 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold capitalize text-white hover:bg-amber-600"
                    >
                      Mark {next}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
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
