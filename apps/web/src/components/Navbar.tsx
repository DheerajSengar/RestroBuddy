import {
  CalendarCheck,
  ChefHat,
  LayoutDashboard,
  LogOut,
  ShoppingBag,
  Sparkles,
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
  onOpenAi: () => void;
  onOpenAuth: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  onOpenCart,
  onOpenAi,
  onOpenAuth,
}: NavbarProps) {
  const { user, logout } = useAuth();
  const { totalItems, tableFromQr } = useCart();

  const navItems: Array<{ id: PageTab; label: string; icon: typeof UtensilsCrossed; roles?: string[] }> = [
    { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
    { id: 'orders', label: 'Live Orders', icon: ShoppingBag },
    { id: 'reservations', label: 'Reservations', icon: CalendarCheck },
    { id: 'kds', label: 'Kitchen (KDS)', icon: ChefHat, roles: ['staff', 'admin'] },
    { id: 'admin', label: 'Admin', icon: LayoutDashboard, roles: ['admin'] },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onSelectTab('menu')}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
              <UtensilsCrossed className="h-5 w-5" />
            </span>
            <div>
              <span className="text-lg font-bold tracking-tight text-stone-900">RestroBuddy</span>
              {tableFromQr && (
                <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                  QR Table {tableFromQr}
                </span>
              )}
            </div>
          </button>
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems
            .filter((item) => !item.roles || (user && item.roles.includes(user.role)))
            .map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-amber-50 text-amber-700'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAi}
            className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 transition hover:bg-amber-100"
          >
            <Sparkles className="h-4 w-4" />
            <span className="hidden sm:inline">AI Waiter</span>
          </button>

          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-stone-800"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            {totalItems > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-xs font-bold text-stone-950">
                {totalItems}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5">
              <div className="hidden text-right sm:block">
                <div className="text-xs font-semibold text-stone-900">{user.name}</div>
                <div className="text-[11px] uppercase tracking-wider text-amber-700">{user.role}</div>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                className="rounded p-1 text-stone-500 hover:bg-stone-200 hover:text-stone-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
            >
              <UserIcon className="h-4 w-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex gap-1 overflow-x-auto border-t border-stone-100 px-4 py-2 md:hidden">
        {navItems
          .filter((item) => !item.roles || (user && item.roles.includes(user.role)))
          .map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  active ? 'bg-amber-100 text-amber-800' : 'text-stone-600'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
      </div>
    </header>
  );
}
