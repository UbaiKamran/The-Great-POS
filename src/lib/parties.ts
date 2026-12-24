export type PartyKind = 'customer' | 'supplier';

/** One row of customer_balances or supplier_balances. */
export interface Party {
  id: string;
  name: string;
  contact_person?: string | null;
  phone: string | null;
  address: string | null;
  is_active: boolean;
  orders: number;
  balance_paisa: number;
}

export interface LedgerRow {
  at: string;
  kind: string;
  ref: string;
  ref_id: string | null;
  added_paisa: number;
  paid_paisa: number;
  balance_paisa: number;
}

export const PARTY_TEXT = {
  customer: {
    title: 'Customers', noun: 'customer', path: '/admin/customers', view: 'customer_balances', total: 'sales_paisa',
    description: 'Accounts for regulars, and what they owe you.',
    totalLabel: 'Total sales', due: 'Owes you', ahead: 'You owe', pay: 'Receive payment', orders: 'Bills', added: 'Sale', docPath: '/admin/sales',
  },
  supplier: {
    title: 'Suppliers', noun: 'supplier', path: '/admin/suppliers', view: 'supplier_balances', total: 'purchases_paisa',
    description: 'Who you buy from, and what you owe them.',
    totalLabel: 'Total purchases', due: 'You owe', ahead: 'Owes you', pay: 'Pay supplier', orders: 'Purchases', added: 'Purchase', docPath: '/admin/purchases',
  },
} as const;
