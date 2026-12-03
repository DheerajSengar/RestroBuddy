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
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCD02F] text-[#0B0D12]">
          <ChefHat className="h-6 w-6" />
        </span>
        <div>
          <h1 className="font-display text-3xl uppercase tracking-wide text-[#FCD02F]">
            KITCHEN DISPLAY SYSTEM (KDS)
          </h1>
          <p className="font-mono-tech text-xs uppercase text-stone-400">
            {activeOrders.length} active ticket{activeOrders.length === 1 ? '' : 's'} in queue
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/20 p-4 text-sm font-medium text-red-300">{error}</div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-2xl bg-[#131722]" />
          ))}
        </div>
      ) : activeOrders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/20 bg-[#131722] p-12 text-center font-mono-tech text-xs uppercase text-stone-400">
          Kitchen is all caught up! New incoming orders will appear automatically.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeOrders.map((order) => {
            const next = NEXT_STATUS[order.status];
            return (
              <div
                key={order.id}
                className="flex flex-col justify-between rounded-2xl border border-white/20 bg-[#131722] p-4 shadow-[4px_4px_0px_#FCD02F]"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <span className="font-display text-2xl text-[#FCD02F]">#{order.id}</span>
                      <span className="font-mono-tech ml-2 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                        {order.orderType.replace('_', '-')}
                        {order.tableNumber ? ` (${order.tableNumber})` : ''}
                      </span>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-medium text-stone-400">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTime(order.createdAt)}
                    </span>
                  </div>

                  <ul className="my-3 space-y-2">
                    {order.items.map((item) => (
                      <li key={item.id} className="text-sm text-stone-200">
                        <span className="font-bold text-[#FF6B35]">{item.quantity}×</span> {item.itemName}
                        {item.modifiers.length > 0 && (
                          <p className="pl-5 text-xs text-stone-400">+ {item.modifiers.join(', ')}</p>
                        )}
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <div className="mb-3 rounded-lg bg-[#FCD02F]/15 p-2 text-xs font-medium text-[#FCD02F]">
                      Note: {order.notes}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <span className="rounded-full bg-[#3B82F6]/25 px-2.5 py-1 text-xs font-bold uppercase text-sky-300">
                    {order.status}
                  </span>
                  {next && (
                    <button
                      onClick={() => void advanceOrder(order.id, next)}
                      className="font-display flex items-center gap-1 rounded-full bg-[#FCD02F] px-4 py-1.5 text-sm uppercase tracking-wider text-[#0B0D12] hover:bg-[#FF6B35] hover:text-white"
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
