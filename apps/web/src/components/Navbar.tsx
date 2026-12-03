import {
  CalendarCheck,
  ChefHat,
  LayoutDashboard,
  LogOut,
  ShoppingBag,
  User as UserIcon,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export type PageTab = 'menu' | 'orders' | 'reservations' | 'kds' | 'admin';

interface NavbarProps {
  activeTab: PageTab;
  onSelectTab: (tab: PageTab) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  onOpenCart,
  onOpenAuth,
}: NavbarProps) {
  const { user, logout } = useAuth();
  const { totalItems, tableFromQr } = useCart();

  const navItems: Array<{ id: PageTab; label: string; icon: typeof UtensilsCrossed; roles?: string[] }> = [
    { id: 'menu', label: 'MENU', icon: UtensilsCrossed },
    { id: 'orders', label: 'ORDERS', icon: ShoppingBag },
    { id: 'reservations', label: 'BOOK TABLE', icon: CalendarCheck },
    { id: 'kds', label: 'KDS', icon: ChefHat, roles: ['staff', 'admin'] },
    { id: 'admin', label: 'ADMIN', icon: LayoutDashboard, roles: ['admin'] },
  ];

  const visibleNav = navItems.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-[#0B0D12]/95 backdrop-blur">
      <div className="mx-auto grid max-w-7xl grid-cols-3 items-center px-4 py-3 sm:px-6">
        {/* Left Zone: Uppercase Nav Links */}
        <nav className="hidden items-center gap-5 md:flex">
          {visibleNav.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`font-mono-tech text-xs font-bold tracking-wider transition ${
                  active
                    ? 'text-[#FCD02F] underline decoration-[#FF6B35] decoration-2 underline-offset-4'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Mobile Left: Compact Brand */}
        <div className="flex items-center md:hidden">
          <button
            onClick={() => onSelectTab('menu')}
            className="font-display text-xl leading-none tracking-wide text-[#FCD02F]"
          >
            RESTRO BUDDY
          </button>
        </div>

        {/* Center Zone: Stacked Wordmark (Desktop) */}
        <div className="hidden justify-center md:flex">
          <button
            onClick={() => onSelectTab('menu')}
            className="group flex flex-col items-center text-center leading-none"
          >
            <span className="font-display text-2xl tracking-wider text-[#FCD02F] transition group-hover:text-white">
              RESTRO
            </span>
            <span className="font-display -mt-1 text-2xl tracking-wider text-white transition group-hover:text-[#FCD02F]">
              BUDDY
            </span>
            {tableFromQr && (
              <span className="font-mono-tech mt-1 rounded-full bg-[#FCD02F] px-2 py-0.5 text-[10px] font-bold text-[#0B0D12]">
                QR TABLE {tableFromQr}
              </span>
            )}
          </button>
        </div>

        {/* Mobile Center: ORDER NOW Pill */}
        <div className="flex justify-center md:hidden">
          <button
            onClick={onOpenCart}
            className="font-display rounded-full bg-[#FCD02F] px-4 py-1.5 text-sm tracking-wider text-[#0B0D12] shadow-sm"
          >
            ORDER NOW {totalItems > 0 ? `(${totalItems})` : ''}
          </button>
        </div>

        {/* Right Zone: Circular Icon Buttons + ORDER NOW Pill */}
        <div className="flex items-center justify-end gap-2">
          {user ? (
            <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-[#131722] px-3 py-1">
              <span className="font-mono-tech hidden text-[11px] font-bold uppercase text-[#FCD02F] sm:inline">
                {user.role}
              </span>
              <button
                onClick={logout}
                title="Sign out"
                className="rounded-full p-0.5 text-stone-300 hover:text-[#FF6B35]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              title="Sign In"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#131722] text-stone-200 transition hover:border-[#FCD02F] hover:text-[#FCD02F]"
            >
              <UserIcon className="h-4 w-4" />
            </button>
          )}

          <button
            onClick={onOpenCart}
            className="font-display hidden items-center gap-2 rounded-full bg-[#FCD02F] px-5 py-2 text-sm tracking-wider text-[#0B0D12] shadow-sm transition hover:bg-[#FF6B35] hover:text-white md:inline-flex"
          >
            <span>ORDER NOW</span>
            {totalItems > 0 && (
              <span className="font-mono-tech flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0B0D12] px-1.5 text-[11px] font-bold text-[#FCD02F]">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Sub-nav */}
      <div className="flex gap-2 overflow-x-auto border-t border-white/10 bg-[#131722] px-4 py-2 md:hidden">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`font-mono-tech flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                active
                  ? 'bg-[#FCD02F] text-[#0B0D12]'
                  : 'border border-white/15 bg-[#0B0D12] text-stone-300'
              }`}
            >
              <Icon className="h-3 w-3" />
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
