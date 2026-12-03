import { BarChart3, Plus, Power, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../lib/api';
import { formatPrice } from '../lib/format';
import type { AnalyticsData, MenuItem } from '../types';

interface AdminPageProps {
  menuItems: MenuItem[];
  onMenuChanged: () => void;
}

export function AdminPage({ menuItems, onMenuChanged }: AdminPageProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Mains');
  const [priceDollars, setPriceDollars] = useState('16.00');
  const [dietary, setDietary] = useState('Vegetarian');
  const [error, setError] = useState('');

  async function loadAnalytics() {
    try {
      const data = await apiRequest<AnalyticsData>('/api/analytics');
      setAnalytics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    }
  }

  useEffect(() => {
    void loadAnalytics();
  }, []);

  async function toggleStock(item: MenuItem) {
    await apiRequest(`/api/menu/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ inStock: !item.inStock }),
    });
    onMenuChanged();
  }

  async function deleteItem(id: number) {
    await apiRequest(`/api/menu/${id}`, { method: 'DELETE' });
    onMenuChanged();
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/menu', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description,
          category,
          priceCents: Math.round(Number(priceDollars) * 100),
          dietaryTags: dietary ? [dietary] : [],
          spiceLevel: 1,
          prepMinutes: 15,
          inStock: true,
        }),
      });
      setName('');
      setDescription('');
      onMenuChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add menu item');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCD02F] text-[#0B0D12]">
          <BarChart3 className="h-6 w-6" />
        </span>
        <div>
          <h1 className="font-display text-3xl uppercase tracking-wide text-[#FCD02F]">
            ADMIN DASHBOARD &amp; MENU CONTROL
          </h1>
          <p className="font-mono-tech text-xs uppercase text-stone-400">
            Live revenue metrics, top dishes, and instant 86/stock toggles.
          </p>
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-500/20 p-3 text-sm text-red-300">{error}</div>}

      {/* KPI Cards */}
      {analytics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/15 bg-[#131722] p-4 shadow-[4px_4px_0px_#FCD02F]">
            <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Total Revenue
            </p>
            <p className="font-display mt-1 text-3xl text-[#FCD02F]">
              {formatPrice(analytics.summary.totalRevenueCents)}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-[#131722] p-4 shadow-[4px_4px_0px_#FCD02F]">
            <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Total Orders
            </p>
            <p className="font-display mt-1 text-3xl text-white">{analytics.summary.totalOrders}</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-[#131722] p-4 shadow-[4px_4px_0px_#FCD02F]">
            <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Avg Order Value
            </p>
            <p className="font-display mt-1 text-3xl text-white">
              {formatPrice(analytics.summary.averageOrderValueCents)}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-[#131722] p-4 shadow-[4px_4px_0px_#FF6B35]">
            <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Est. Kitchen Wait
            </p>
            <p className="font-display mt-1 text-3xl text-[#FF6B35]">
              {analytics.summary.estimatedWaitMinutes} MINS
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          {analytics && (
            <div className="rounded-2xl border border-white/15 bg-[#131722] p-5">
              <h2 className="font-display mb-3 text-xl uppercase text-[#FCD02F]">
                TOP SELLING DISHES
              </h2>
              <div className="space-y-2.5">
                {analytics.topDishes.map((dish) => (
                  <div key={dish.name} className="flex items-center justify-between text-sm">
                    <span className="font-medium text-stone-200">{dish.name}</span>
                    <span className="text-xs font-semibold text-[#FF6B35]">
                      {dish.totalSold} sold ({formatPrice(dish.revenueCents)})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-white/15 bg-[#131722] p-5">
            <h2 className="font-display text-xl uppercase text-[#FCD02F]">ADD NEW MENU ITEM</h2>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dish name"
              className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white"
            />
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description..."
              className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white"
              >
                {['Starters', 'Mains', 'Salads', 'Desserts', 'Drinks'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={priceDollars}
                onChange={(e) => setPriceDollars(e.target.value)}
                className="rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              type="text"
              value={dietary}
              onChange={(e) => setDietary(e.target.value)}
              placeholder="Dietary tag (e.g. Vegan)"
              className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              className="font-display flex w-full items-center justify-center gap-1.5 rounded-full bg-[#FCD02F] py-2.5 text-sm uppercase tracking-wider text-[#0B0D12] hover:bg-[#FF6B35] hover:text-white"
            >
              <Plus className="h-4 w-4" />
              Add Dish
            </button>
          </form>
        </div>

        {/* Inventory & Menu Table */}
        <div className="rounded-2xl border border-white/15 bg-[#131722] p-5 lg:col-span-2">
          <h2 className="font-display mb-4 text-xl uppercase text-[#FCD02F]">
            MENU &amp; STOCK CONTROL
          </h2>
          <div className="divide-y divide-white/10">
            {menuItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                  <p className="text-xs text-stone-400">
                    {item.category} • {formatPrice(item.priceCents)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => void toggleStock(item)}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      item.inStock
                        ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                        : 'bg-red-500/20 text-red-300 hover:bg-red-500/30'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {item.inStock ? 'In Stock' : "86'd"}
                  </button>
                  <button
                    onClick={() => void deleteItem(item.id)}
                    title="Delete item"
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-red-500/20 hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
