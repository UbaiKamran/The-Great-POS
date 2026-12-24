import { formatDateTime } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import type { ReceiptData } from '@/lib/receipt';
import { METHOD_LABELS } from '@/components/sales-table';

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? 'text-base font-semibold' : ''}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

/** The printed bill. Sized for an 80 mm receipt roll. */
export function Receipt({ sale }: { sale: ReceiptData }) {
  const { shop } = sale;
  const money = (paisa: number) => formatMoney(paisa, shop.currency);
  const change = sale.payment_method === 'cash' && sale.tendered_paisa ? sale.tendered_paisa - sale.total_paisa : 0;
  const due = sale.total_paisa - sale.paid_paisa;

  return (
    <article className="print-area mx-auto w-full max-w-xs bg-white text-[13px] leading-relaxed text-foreground">
      <header className="text-center">
        <p className="font-heading text-lg leading-tight font-semibold">{shop.business_name}</p>
        {shop.address && <p>{shop.address}</p>}
        {shop.phone && <p>{shop.phone}</p>}
      </header>
      <dl className="my-3 border-y border-dashed border-foreground/30 py-2">
        <Line label="Invoice" value={sale.invoice_no} />
        <Line label="Date" value={formatDateTime(sale.created_at)} />
        <Line label="Cashier" value={sale.cashier_name} />
        {sale.customer && <Line label="Customer" value={sale.customer.name} />}
      </dl>
      {sale.status !== 'completed' && (
        <p className="mb-3 border-2 border-foreground py-1 text-center font-semibold uppercase">{sale.status}</p>
      )}
      <ul className="space-y-1.5">
        {sale.items.map((i) => (
          <li key={i.id}>
            <p>{i.product_name}</p>
            <p className="flex justify-between tabular-nums">
              <span className="text-muted-foreground">{i.qty} × {money(i.unit_price_paisa)}</span>
              <span>{money(i.qty * i.unit_price_paisa)}</span>
            </p>
          </li>
        ))}
      </ul>
      <dl className="mt-3 space-y-0.5 border-t border-dashed border-foreground/30 pt-2">
        <Line label="Subtotal" value={money(sale.subtotal_paisa)} />
        {sale.discount_paisa > 0 && <Line label="Discount" value={money(-sale.discount_paisa)} />}
        {sale.tax_paisa > 0 && <Line label="Sales tax" value={money(sale.tax_paisa)} />}
        <Line label="Total" value={money(sale.total_paisa)} strong />
        {sale.paid_paisa > 0 && (
          <Line label={`Paid (${METHOD_LABELS[sale.payment_method]})`} value={money(change > 0 ? sale.tendered_paisa! : sale.paid_paisa)} />
        )}
        {change > 0 && <Line label="Change" value={money(change)} />}
        {due > 0 && <Line label="Added to account" value={money(due)} />}
      </dl>
      {shop.receipt_footer && <p className="mt-4 text-center">{shop.receipt_footer}</p>}
    </article>
  );
}
