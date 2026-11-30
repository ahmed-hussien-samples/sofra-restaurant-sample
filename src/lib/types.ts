export interface TableRow {
  id: number; name: string; seats: number; zone: string; status: 'free' | 'seated' | 'reserved';
  order_id: number | null; order_code: string | null; guests: number | null; total: number | null;
}
export interface MenuCategory { id: number; name: string; name_ar: string; station: 'kitchen' | 'bar' }
export interface MenuItem {
  id: number; category_id: number | null; name: string; name_ar: string; description: string | null;
  price: number; station: 'kitchen' | 'bar'; prep_minutes: number; available: number;
}
export type ItemStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'void';
export interface Order {
  id: number; code: string; table_id: number | null; table_name?: string | null; guests: number;
  status: 'open' | 'served' | 'paid' | 'cancelled'; waiter?: string | null; waiter_id: number | null;
  notes: string | null; opened_at: string; closed_at: string | null; total?: number; items?: number;
}
export interface OrderItem {
  id: number; order_id: number; menu_item_id: number | null; name: string; qty: number; price: number;
  station: 'kitchen' | 'bar'; status: ItemStatus; notes: string | null; created_at: string;
  code?: string; table_name?: string | null; opened_at?: string;
}
export interface Payment { id: number; amount: number; tip: number; method: string; created_at: string }
