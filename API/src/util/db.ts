export type OrderStatus = 'novo' | 'preparo' | 'pronto' | 'entregue' | 'cancelado';
export type PaymentMethod = 'PIX' | 'CARD' | 'CASH';
export type PaymentStatus = 'pending' | 'paid' | 'refused' | 'refunded';

export interface OrderItem {
  productId: string;
  name: string;
  variant?: string;
  quantity: number;
  price: number;
  modifiers?: { name: string; priceExtra: number }[];
  note?: string;
}

export interface Order {
  id: string;
  storeId: string;
  tableId?: string | null;
  channel: 'mesa' | 'balcao' | 'delivery';
  items: OrderItem[];
  subtotal: number;
  serviceTax: number;
  tip: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  payment?: {
    method?: PaymentMethod;
    amount?: number;
    status: PaymentStatus;
    txid?: string;
  };
  invoice?: {
    id: string;
    type: 'NFC-e' | 'NF-e';
    status: 'authorized' | 'rejected' | 'pending';
    key?: string;
    number?: string;
    xmlUrl?: string;
    danfeUrl?: string;
    message?: string;
  };
  history: { at: string; event: string; data?: any }[];
}

class MemoryDB {
  orders: Map<string, Order> = new Map();
}

export const db = new MemoryDB();
