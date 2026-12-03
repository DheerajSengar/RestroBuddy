export type UserRole = 'customer' | 'staff' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface MenuModifier {
  name: string;
  priceCents: number;
}

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  imageUrl: string;
  dietaryTags: string[];
  spiceLevel: number;
  prepMinutes: number;
  inStock: boolean;
  modifiers: MenuModifier[];
}

export interface CartItem {
  key: string;
  menuItem: MenuItem;
  quantity: number;
  selectedModifiers: string[];
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  id: number;
  menuItemId: number;
  itemName: string;
  quantity: number;
  unitPriceCents: number;
  modifiers: string[];
}

export interface Order {
  id: number;
  userId: number | null;
  customerName: string;
  orderType: 'dine_in' | 'delivery' | 'pickup';
  tableNumber: string | null;
  deliveryAddress: string | null;
  status: OrderStatus;
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  promoCode: string | null;
  estimatedMinutes: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface TableAvailability {
  id: number;
  tableNumber: string;
  capacity: number;
  zone: string;
  available: boolean;
  isBooked: boolean;
}

export interface Reservation {
  id: number;
  customer_name: string;
  customer_email: string;
  party_size: number;
  table_id: number;
  table_number: string;
  zone: string;
  reservation_date: string;
  time_slot: string;
  status: 'confirmed' | 'seated' | 'completed' | 'cancelled';
  special_requests: string | null;
}

export interface AnalyticsData {
  summary: {
    totalOrders: number;
    totalRevenueCents: number;
    averageOrderValueCents: number;
    activeKitchenOrders: number;
    estimatedWaitMinutes: number;
  };
  topDishes: Array<{ name: string; totalSold: number; revenueCents: number }>;
  orderTypeBreakdown: Array<{ orderType: string; count: number; revenueCents: number }>;
  reservationStats: { totalReservations: number; upcomingConfirmed: number };
}
