import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Flame,
  MapPin,
  Plus,
  QrCode,
  Search,
  Star,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../lib/format';
import type { MenuItem } from '../types';

interface MenuPageProps {
  items: MenuItem[];
  loading: boolean;
  onBookTable: () => void;
}

const CATEGORIES = ['All', 'Starters', 'Mains', 'Salads', 'Desserts', 'Drinks'];
const DIETARY_FILTERS = ['Vegan', 'Vegetarian', 'Gluten-Free', 'Pescatarian', 'High-Protein'];

export function MenuPage({ items, loading, onBookTable }: MenuPageProps) {
  const { addItem, tableFromQr, setTableFromQr } = useCart();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [dietary, setDietary] = useState<string | null>(null);
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [selectedMods, setSelectedMods] = useState<string[]>([]);
  const [carouselStart, setCarouselStart] = useState(0);

  const [rating, setRating] = useState(5);
  const [visitDate, setVisitDate] = useState(new Date().toISOString().slice(0, 10));
  const [reviewSent, setReviewSent] = useState(false);

  const popularItems = useMemo(() => {
    const pool = items.filter((i) => i.inStock);
    if (pool.length === 0) return [];
    const result: MenuItem[] = [];
    for (let idx = 0; idx < Math.min(3, pool.length); idx += 1) {
      result.push(pool[(carouselStart + idx) % pool.length]);
    }
    return result;
  }, [items, carouselStart]);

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

  function scrollToMenu() {
    document.getElementById('full-menu-section')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO SECTION — Dark Slate Tiled Diner Counter */}
      <section className="bg-diner-tiles relative border-b border-white/15 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl text-center">
          <p className="font-mono-tech mb-2 text-xs font-bold uppercase tracking-widest text-[#FF6B35]">
            LIVE KITCHEN SYNC • QR TABLE ORDERING • SMART RESERVATIONS
          </p>
          <h1 className="font-display mx-auto max-w-4xl text-4xl uppercase leading-[0.95] tracking-wide text-[#FCD02F] sm:text-6xl md:text-7xl">
            YOUR FRIENDLY, NEIGHBORHOOD KITCHEN &amp; DINER
          </h1>

          {/* Hero Tray / Food Spread Showcase */}
          <div className="relative mx-auto mt-8 max-w-4xl overflow-hidden rounded-3xl border-2 border-white/20 bg-[#131722] p-2 shadow-[8px_8px_0px_#FCD02F]">
            <img
              src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1400&q=85"
              alt="RestroBuddy signature spread"
              className="h-64 w-full rounded-2xl object-cover sm:h-96"
            />
            <div className="absolute left-5 top-5 -rotate-6 rounded-full border-2 border-[#0B0D12] bg-[#FCD02F] px-3.5 py-1.5 shadow-md">
              <span className="font-display text-sm tracking-wider text-[#0B0D12]">
                FRESH OFF THE GRILL
              </span>
            </div>
          </div>

          {/* Primary Hero CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={scrollToMenu}
              className="font-display rounded-full bg-[#FCD02F] px-8 py-3 text-lg tracking-wider text-[#0B0D12] shadow-[4px_4px_0px_#FF6B35] transition hover:-translate-y-0.5 hover:bg-[#FF6B35] hover:text-white"
            >
              ORDER NOW
            </button>
            <button
              onClick={() => setTableFromQr(tableFromQr ? null : 'T4')}
              className="font-mono-tech flex items-center gap-2 rounded-full border border-white/25 bg-[#131722] px-5 py-3 text-xs font-bold uppercase text-stone-200 transition hover:border-[#FCD02F] hover:text-[#FCD02F]"
            >
              <QrCode className="h-4 w-4" />
              {tableFromQr ? `QR ACTIVE: TABLE ${tableFromQr}` : 'SIMULATE QR TABLE'}
            </button>
          </div>
        </div>
      </section>

      {/* 2. KINETIC MARQUEE STRIP */}
      <div className="overflow-hidden border-b border-white/15 bg-[#FCD02F] py-3">
        <div className="animate-marquee items-center gap-6">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-6 pr-6">
              <span className="font-display text-2xl uppercase tracking-wider text-[#0B0D12]">
                LOCAL, FRESH, DAMN TASTY
              </span>
              <span className="font-display text-2xl text-[#D15223]">★</span>
              <span className="font-display text-stroke-blue text-2xl uppercase tracking-wider">
                LIVE KITCHEN DISPLAY
              </span>
              <span className="font-display text-2xl text-[#D15223]">★</span>
              <span className="font-display text-2xl uppercase tracking-wider text-[#0B0D12]">
                USE CODE WELCOME15 FOR 15% OFF
              </span>
              <span className="font-display text-2xl text-[#D15223]">★</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. POPULAR POSITIONS 3-ITEM CAROUSEL */}
      {!loading && popularItems.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <h2 className="font-display text-3xl uppercase tracking-wide text-[#FCD02F] sm:text-5xl">
              CHECK OUR POPULAR POSITIONS
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setCarouselStart((prev) => (prev - 1 + items.length) % Math.max(1, items.length))
                }
                aria-label="Previous popular dishes"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#131722] text-white transition hover:border-[#FCD02F] hover:text-[#FCD02F]"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() =>
                  setCarouselStart((prev) => (prev + 1) % Math.max(1, items.length))
                }
                aria-label="Next popular dishes"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#FF6B35] bg-[#FF6B35] text-white transition hover:bg-[#FCD02F] hover:text-[#0B0D12]"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="grid items-center gap-6 md:grid-cols-3">
            {popularItems.map((item, index) => {
              const isCenter = index === 1;
              const stickerText =
                index === 1 ? 'HOUSE FAVORITE' : item.spiceLevel >= 2 ? 'SPICY HIT' : 'CLASSIC';
              return (
                <div
                  key={item.id}
                  className={`relative flex flex-col rounded-3xl border border-white/20 bg-[#131722] p-5 transition ${
                    isCenter
                      ? 'shadow-[8px_8px_0px_#FCD02F] md:scale-105'
                      : 'shadow-[4px_4px_0px_rgba(255,255,255,0.12)]'
                  }`}
                >
                  <div className="absolute -left-2 -top-3 z-10 -rotate-12 rounded-full border-2 border-[#0B0D12] bg-[#FCD02F] px-3 py-1 shadow-sm">
                    <span className="font-display text-xs tracking-wider text-[#0B0D12]">
                      {stickerText}
                    </span>
                  </div>

                  <div className="h-52 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D12]">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="mt-4 flex-1 text-center">
                    <h3 className="font-display text-2xl uppercase tracking-wide text-white">
                      {item.name}
                    </h3>
                    <p className="font-mono-tech mt-2 text-[11px] uppercase leading-relaxed text-stone-400">
                      {item.description}{' '}
                      {item.dietaryTags.map((tag) => (
                        <span
                          key={tag}
                          className="ml-1 font-bold text-[#FCD02F] underline decoration-[#FF6B35] underline-offset-2"
                        >
                          {tag}
                        </span>
                      ))}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-dashed border-white/15 pt-4">
                    <span className="font-display text-2xl text-[#FF6B35]">
                      {formatPrice(item.priceCents)}
                    </span>
                    <button
                      onClick={() => handleAddClick(item)}
                      className="font-display rounded-full bg-[#FCD02F] px-5 py-2 text-sm tracking-wider text-[#0B0D12] transition hover:bg-[#FF6B35] hover:text-white"
                    >
                      + ADD
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <button
              onClick={scrollToMenu}
              className="font-display rounded-full border border-white/25 bg-[#131722] px-8 py-3 text-base tracking-wider text-[#FCD02F] transition hover:bg-[#FCD02F] hover:text-[#0B0D12]"
            >
              SEE ALL MENU
            </button>
          </div>
        </section>
      )}

      {/* 4. FULL INTERACTIVE MENU SECTION */}
      <section
        id="full-menu-section"
        className="border-t border-white/15 bg-[#0F131D] px-4 py-12 sm:px-6"
      >
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#FF6B35]">
                CUSTOMIZE &amp; ORDER
              </p>
              <h2 className="font-display text-3xl uppercase tracking-wide text-white sm:text-4xl">
                FULL MENU
              </h2>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FCD02F]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="SEARCH DISHES..."
                className="font-mono-tech w-full rounded-full border border-white/20 bg-[#131722] py-2 pl-10 pr-4 text-xs uppercase text-white placeholder:text-stone-500 focus:border-[#FCD02F] focus:outline-none"
              />
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`font-display rounded-full px-5 py-2 text-sm uppercase tracking-wider transition ${
                  category === cat
                    ? 'bg-[#FCD02F] text-[#0B0D12]'
                    : 'border border-white/20 bg-[#131722] text-stone-200 hover:border-[#FCD02F] hover:text-[#FCD02F]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Dietary Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tech text-[11px] font-bold uppercase text-stone-400">
              ALLERGENS / DIETARY:
            </span>
            {DIETARY_FILTERS.map((tag) => {
              const active = dietary === tag;
              return (
                <button
                  key={tag}
                  onClick={() => setDietary(active ? null : tag)}
                  className={`font-mono-tech rounded-full px-3 py-1 text-[11px] font-bold uppercase transition ${
                    active
                      ? 'bg-[#FF6B35] text-white'
                      : 'border border-white/15 bg-[#131722] text-stone-300 hover:border-[#FCD02F]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {/* Menu Grid */}
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-3xl bg-[#131722]" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/20 bg-[#131722] p-12 text-center font-mono-tech text-xs uppercase text-stone-400">
              No dishes match your current filters.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className={`group relative flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#131722] shadow-[4px_4px_0px_rgba(252,208,47,0.25)] transition hover:-translate-y-1 hover:border-[#FCD02F]/60 ${
                    !item.inStock ? 'opacity-60' : ''
                  }`}
                >
                  <div className="relative h-48 overflow-hidden border-b border-white/10 bg-[#0B0D12]">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {!item.inStock && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/75">
                        <span className="font-display rounded-full bg-[#FF6B35] px-4 py-1 text-sm uppercase tracking-wider text-white">
                          SOLD OUT (86&apos;D)
                        </span>
                      </div>
                    )}
                    <span className="font-mono-tech absolute left-3 top-3 rounded-full border border-white/20 bg-[#0B0D12]/90 px-3 py-0.5 text-[11px] font-bold uppercase text-[#FCD02F]">
                      {item.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xl uppercase tracking-wide text-white">
                        {item.name}
                      </h3>
                      <span className="font-display shrink-0 text-xl text-[#FF6B35]">
                        {formatPrice(item.priceCents)}
                      </span>
                    </div>

                    <p className="font-mono-tech mt-2 flex-1 text-[11px] uppercase leading-relaxed text-stone-400">
                      {item.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {item.dietaryTags.map((tag) => (
                        <span
                          key={tag}
                          className="font-mono-tech text-[10px] font-bold uppercase text-[#FCD02F] underline decoration-[#FF6B35] underline-offset-2"
                        >
                          {tag}
                        </span>
                      ))}
                      {item.spiceLevel > 0 && (
                        <span className="font-mono-tech inline-flex items-center gap-0.5 rounded-full bg-[#FF6B35]/20 px-2 py-0.5 text-[10px] font-bold text-[#FF6B35]">
                          <Flame className="h-3 w-3" />
                          {'🌶️'.repeat(item.spiceLevel)}
                        </span>
                      )}
                      <span className="font-mono-tech ml-auto inline-flex items-center gap-1 text-[10px] font-bold text-stone-400">
                        <Clock className="h-3 w-3" />
                        {item.prepMinutes}M
                      </span>
                    </div>

                    <button
                      disabled={!item.inStock}
                      onClick={() => handleAddClick(item)}
                      className="font-display mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#FCD02F] py-2.5 text-sm uppercase tracking-wider text-[#0B0D12] transition hover:bg-[#FF6B35] hover:text-white disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400"
                    >
                      <Plus className="h-4 w-4" />
                      {item.modifiers.length > 0 ? 'CUSTOMIZE & ADD' : 'ADD TO ORDER'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. FULL-BLEED DEEP COBALT "ABOUT RESTROBUDDY" SECTION */}
      <section className="border-t border-white/15 bg-[#0D1E4A] px-4 py-14 text-white sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-center gap-8 lg:grid-cols-3">
            <h2 className="font-display text-5xl uppercase leading-none tracking-wide text-[#FCD02F] sm:text-6xl">
              ABOUT RESTRO BUDDY
            </h2>
            <p className="font-mono-tech text-xs uppercase leading-relaxed text-stone-200">
              CRAFTED FOR NEIGHBORHOOD ENERGY AND ZERO-FRICTION DINING. FROM WOOD-FIRED FLATBREADS
              TO REAL-TIME KITCHEN TICKETS, EVERY PLATE IS BUILT FRESH TO ORDER AND TRACKED LIVE.
            </p>
            <div className="flex lg:justify-end">
              <button
                onClick={onBookTable}
                className="font-display rounded-full bg-[#FCD02F] px-7 py-3 text-base uppercase tracking-wider text-[#0B0D12] shadow-[4px_4px_0px_#FF6B35] transition hover:bg-white"
              >
                BOOK A TABLE
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 items-center gap-4 sm:grid-cols-4">
            <img
              src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80"
              alt="Diner interior"
              className="h-44 w-full rounded-2xl border border-white/25 object-cover"
            />
            <img
              src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80"
              alt="Flatbread"
              className="mx-auto h-44 w-44 rounded-full border-4 border-[#FCD02F] object-cover"
            />
            <img
              src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80"
              alt="Dining tables"
              className="h-44 w-full rounded-2xl border border-white/25 object-cover"
            />
            <img
              src="https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80"
              alt="Citrus fizz"
              className="mx-auto h-44 w-44 rounded-full border-4 border-[#FCD02F] object-cover"
            />
          </div>
        </div>
      </section>

      {/* 6. LOCATION & RATE YOUR EXPERIENCE FOOTER BAND */}
      <section className="bg-rb-monogram border-t border-white/15 px-4 py-12 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/20 bg-[#131722] p-6 shadow-[6px_6px_0px_#FCD02F]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-3xl uppercase text-[#FCD02F]">VISIT THE DINER</h3>
              <span className="font-mono-tech rounded-full bg-[#FCD02F] px-3 py-1 text-[11px] font-bold uppercase text-[#0B0D12]">
                OPEN DAILY
              </span>
            </div>
            <p className="font-mono-tech mt-3 flex items-center gap-2 text-xs uppercase text-stone-300">
              <MapPin className="h-4 w-4 text-[#FF6B35]" />
              24 NEIGHBORHOOD AVE — WINDOW, MAIN HALL &amp; PATIO SEATING
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={onBookTable}
                className="font-display rounded-full bg-[#FCD02F] px-6 py-2.5 text-sm uppercase tracking-wider text-[#0B0D12] hover:bg-[#FF6B35] hover:text-white"
              >
                VIEW FLOOR PLAN
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/20 bg-[#0D1E4A] p-6 text-white shadow-[6px_6px_0px_#FF6B35]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-3xl uppercase text-[#FCD02F]">
                RATE YOUR EXPERIENCE
              </h3>
              <span className="font-display rounded-full bg-[#FCD02F] px-3 py-1 text-xs uppercase text-[#0B0D12]">
                RESTRO
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    setRating(star);
                    setReviewSent(false);
                  }}
                  className="transition hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      star <= rating ? 'fill-[#FCD02F] text-[#FCD02F]' : 'text-white/30'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="font-mono-tech rounded-full border border-white/20 bg-[#0B0D12] px-4 py-2 text-xs font-bold text-[#FCD02F] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setReviewSent(true)}
                className="font-display rounded-full bg-[#FCD02F] px-6 py-2 text-sm uppercase tracking-wider text-[#0B0D12] hover:bg-white"
              >
                {reviewSent ? 'THANKS FOR RATING!' : 'SUBMIT RATING'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Modifier Modal */}
      {customizing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/20 bg-[#131722] p-6 shadow-[8px_8px_0px_#FCD02F]">
            <h3 className="font-display text-2xl uppercase text-[#FCD02F]">{customizing.name}</h3>
            <p className="font-mono-tech mt-1 text-xs uppercase text-stone-400">
              SELECT OPTIONAL ADD-ONS
            </p>

            <div className="mt-4 space-y-2">
              {customizing.modifiers.map((mod) => {
                const checked = selectedMods.includes(mod.name);
                return (
                  <label
                    key={mod.name}
                    className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/15 bg-[#0B0D12] p-3 hover:border-[#FCD02F]"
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
                        className="h-4 w-4 accent-[#FCD02F]"
                      />
                      <span className="font-mono-tech text-xs font-bold uppercase text-stone-200">
                        {mod.name}
                      </span>
                    </div>
                    <span className="font-display text-base text-[#FF6B35]">
                      +{formatPrice(mod.priceCents)}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setCustomizing(null)}
                className="font-display flex-1 rounded-full border border-white/25 bg-[#0B0D12] py-2.5 text-sm uppercase tracking-wider text-stone-200"
              >
                CANCEL
              </button>
              <button
                onClick={confirmCustomization}
                className="font-display flex-1 rounded-full bg-[#FCD02F] py-2.5 text-sm uppercase tracking-wider text-[#0B0D12] hover:bg-[#FF6B35] hover:text-white"
              >
                ADD TO CART
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
