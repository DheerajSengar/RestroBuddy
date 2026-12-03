import { Plus, Send, Sparkles, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../lib/api';
import { formatPrice } from '../lib/format';
import type { MenuItem } from '../types';

interface AiWaiterModalProps {
  open: boolean;
  onClose: () => void;
  menuItems: MenuItem[];
}

interface AiResponse {
  reply: string;
  recommendedItems: Array<{
    id: number;
    name: string;
    category: string;
    priceCents: number;
    reason: string;
  }>;
  source: string;
}

const SUGGESTION_PROMPTS = [
  'Spicy dinner under $20',
  'Vegan and gluten-free options',
  'Quick starter + refreshing drink pairing',
  'Best dessert for chocolate lovers',
];

export function AiWaiterModal({ open, onClose, menuItems }: AiWaiterModalProps) {
  const { addItem } = useCart();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiResponse | null>(null);
  const [error, setError] = useState('');

  if (!open) return null;

  async function askWaiter(promptText: string) {
    if (!promptText.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AiResponse>('/api/ai/recommend', {
        method: 'POST',
        body: JSON.stringify({ query: promptText }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach AI Waiter');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void askWaiter(query);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-stone-900">AI Waiter & Pairing Assistant</h2>
              <p className="text-xs text-stone-500">Ask by dietary need, spice, budget, or mood</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-stone-400 hover:bg-stone-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {SUGGESTION_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setQuery(p);
                void askWaiter(p);
              }}
              className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              {p}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Vegetarian dish under $18 with a drink..."
            className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Ask
          </button>
        </form>

        {error && <p className="mt-3 text-xs font-medium text-red-600">{error}</p>}

        {loading && (
          <div className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
            Checking today&apos;s fresh kitchen inventory...
          </div>
        )}

        {result && !loading && (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl bg-amber-50/70 p-3.5 text-sm text-stone-800 ring-1 ring-amber-200">
              {result.reply}
            </div>
            <div className="space-y-2">
              {result.recommendedItems.map((rec) => {
                const fullItem = menuItems.find((m) => m.id === rec.id);
                return (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded-xl border border-stone-200 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-stone-900">{rec.name}</p>
                      <p className="text-xs text-stone-500">
                        {rec.reason} • {formatPrice(rec.priceCents)}
                      </p>
                    </div>
                    {fullItem && (
                      <button
                        type="button"
                        onClick={() => addItem(fullItem, [])}
                        className="flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
