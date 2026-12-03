import { Clock, Flame, Plus, QrCode, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../lib/format';
import type { MenuItem } from '../types';

interface MenuPageProps {
  items: MenuItem[];
  loading: boolean;
  onOpenAi: () => void;
}

const CATEGORIES = ['All', 'Starters', 'Mains', 'Salads', 'Desserts', 'Drinks'];
const DIETARY_FILTERS = ['Vegan', 'Vegetarian', 'Gluten-Free', 'Pescatarian', 'High-Protein'];

export function MenuPage({ items, loading, onOpenAi }: MenuPageProps) {
  const { addItem, tableFromQr, setTableFromQr } = useCart();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [dietary, setDietary] = useState<string | null>(null);
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [selectedMods, setSelectedMods] = useState<string[]>([]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (dietary && !item.dietaryTags.includes(dietary)) return false;
      if (
        search.trim() &&
        !item.name.toLowerCase().includes(search.toLowerCase()) &&
        !item.description.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [items, category, dietary, search]);

  function handleAddClick(item: MenuItem) {
    if (!item.inStock) return;
    if (item.modifiers.length > 0) {
      setSelectedMods([]);
      setCustomizing(item);
    } else {
      addItem(item, []);
    }
  }

  function confirmCustomization() {
    if (!customizing) return;
    addItem(customizing, selectedMods);
    setCustomizing(null);
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-stone-900 via-stone-800 to-amber-950 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
              <Sparkles className="h-3.5 w-3.5" />
              Live Kitchen Sync & Smart Ordering
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              Crafted plates, live kitchen tracking, zero wait.
            </h1>
            <p className="text-sm text-stone-300">
              Customize dishes, apply promo codes (<code className="text-amber-300">WELCOME15</code>), or ask our AI Waiter for instant pairings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={onOpenAi}
              className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-stone-950 shadow-sm hover:bg-amber-400"
            >
              <Sparkles className="h-4 w-4" />
              Ask AI Waiter
            </button>
            <button
              onClick={() => setTableFromQr(tableFromQr ? null : 'T4')}
              className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/20"
            >
              <QrCode className="h-4 w-4" />
              {tableFromQr ? `QR Active: ${tableFromQr}` : 'Simulate QR Table'}
            </button>
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes, ingredients..."
              className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-9 pr-4 text-sm shadow-sm focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  category === cat
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">Dietary:</span>
          {DIETARY_FILTERS.map((tag) => {
            const active = dietary === tag;
            return (
              <button
                key={tag}
                onClick={() => setDietary(active ? null : tag)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu Grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-stone-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-stone-500">
          No dishes match your current filters.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className={`group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-md ${
                !item.inStock ? 'opacity-65' : ''
              }`}
            >
              <div className="relative h-48 overflow-hidden bg-stone-100">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                {!item.inStock && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                      Sold Out (86&apos;d)
                    </span>
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-stone-800 backdrop-blur">
                  {item.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-stone-900">{item.name}</h3>
                  <span className="shrink-0 text-base font-bold text-amber-700">
                    {formatPrice(item.priceCents)}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-stone-600">
                  {item.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {item.dietaryTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                    >
                      {tag}
                    </span>
                  ))}
                  {item.spiceLevel > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">
                      <Flame className="h-3 w-3" />
                      {'🌶️'.repeat(item.spiceLevel)}
                    </span>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-stone-400">
                    <Clock className="h-3 w-3" />
                    {item.prepMinutes}m
                  </span>
                </div>

                <button
                  disabled={!item.inStock}
                  onClick={() => handleAddClick(item)}
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-stone-900 py-2.5 text-xs font-bold text-white transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-stone-300"
                >
                  <Plus className="h-4 w-4" />
                  {item.modifiers.length > 0 ? 'Customize & Add' : 'Add to Order'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modifier Modal */}
      {customizing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-stone-900">{customizing.name}</h3>
            <p className="mt-1 text-xs text-stone-500">Select optional add-ons</p>

            <div className="mt-4 space-y-2">
              {customizing.modifiers.map((mod) => {
                const checked = selectedMods.includes(mod.name);
                return (
                  <label
                    key={mod.name}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 p-3 hover:bg-stone-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedMods((prev) =>
                            checked ? prev.filter((m) => m !== mod.name) : [...prev, mod.name],
                          )
                        }
                        className="h-4 w-4 accent-amber-600"
                      />
                      <span className="text-sm font-medium text-stone-800">{mod.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-amber-700">
                      +{formatPrice(mod.priceCents)}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setCustomizing(null)}
                className="flex-1 rounded-xl border border-stone-300 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmCustomization}
                className="flex-1 rounded-xl bg-amber-600 py-2.5 text-sm font-bold text-white hover:bg-amber-700"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
