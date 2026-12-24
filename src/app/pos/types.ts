export interface PosProduct {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  price_paisa: number;
  stock_qty: number;
  reorder_level: number;
  category_id: string | null;
  category_name: string | null;
}

export interface PosCustomer {
  id: string;
  name: string;
  phone: string | null;
}

export interface CartLine {
  product: PosProduct;
  qty: number;
}

export type PayMethod = 'cash' | 'card' | 'online' | 'credit';
