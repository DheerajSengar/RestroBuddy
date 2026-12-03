import { useEffect, useState } from 'react';
import { AiWaiterModal } from './components/AiWaiterModal';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { Navbar, type PageTab } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { apiRequest, subscribeToRealtime } from './lib/api';
import { AdminPage } from './pages/AdminPage';
import { KdsPage } from './pages/KdsPage';
import { MenuPage } from './pages/MenuPage';
import { OrdersPage } from './pages/OrdersPage';
import { ReservationsPage } from './pages/ReservationsPage';
import type { MenuItem, Order } from './types';

function RestroBuddyShell() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<PageTab>('menu');
  const [cartOpen, setCartOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [realtimeVersion, setRealtimeVersion] = useState(0);

  async function fetchMenu() {
    try {
      const res = await apiRequest<{ items: MenuItem[] }>('/api/menu');
      setMenuItems(res.items);
    } finally {
      setMenuLoading(false);
    }
  }

  async function fetchOrders() {
    const res = await apiRequest<{ orders: Order[] }>('/api/orders');
    setOrders(res.orders);
  }

  useEffect(() => {
    void fetchMenu();
  }, []);

  useEffect(() => {
    void fetchOrders();
  }, [user]);

  useEffect(() => {
    const unsubscribe = subscribeToRealtime((type) => {
      if (type === 'menu.updated') {
        void fetchMenu();
      }
      if (type === 'order.created' || type === 'order.updated') {
        void fetchOrders();
        setRealtimeVersion((v) => v + 1);
      }
    });
    return unsubscribe;
  }, []);

  function handleOrderPlaced(newOrder: Order) {
    setOrders((prev) => [newOrder, ...prev]);
    setActiveTab('orders');
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCart={() => setCartOpen(true)}
        onOpenAi={() => setAiOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'menu' && (
          <MenuPage items={menuItems} loading={menuLoading} onOpenAi={() => setAiOpen(true)} />
        )}
        {activeTab === 'orders' && (
          <OrdersPage orders={orders} onRefresh={() => void fetchOrders()} />
        )}
        {activeTab === 'reservations' && <ReservationsPage />}
        {activeTab === 'kds' && <KdsPage realtimeVersion={realtimeVersion} />}
        {activeTab === 'admin' && (
          <AdminPage menuItems={menuItems} onMenuChanged={() => void fetchMenu()} />
        )}
      </main>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onOrderPlaced={handleOrderPlaced}
      />
      <AiWaiterModal open={aiOpen} onClose={() => setAiOpen(false)} menuItems={menuItems} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <RestroBuddyShell />
      </CartProvider>
    </AuthProvider>
  );
}
