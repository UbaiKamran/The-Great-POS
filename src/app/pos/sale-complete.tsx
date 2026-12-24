'use client';

import { PrintButton } from '@/components/print-button';
import { Receipt } from '@/components/receipt';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { formatMoney } from '@/lib/money';
import type { ReceiptData } from '@/lib/receipt';

export function SaleComplete({ receipt, onClose }: { receipt: ReceiptData | null; onClose: () => void }) {
  if (!receipt) return null;
  const change = receipt.payment_method === 'cash' ? (receipt.tendered_paisa ?? 0) - receipt.total_paisa : 0;
  return (
    <Modal open onClose={onClose} title="Sale saved" className="max-w-md"
      description={change > 0 ? <>Give <strong className="text-foreground">{formatMoney(change, receipt.shop.currency)}</strong> change.</> : receipt.invoice_no}>
      <div className="max-h-[50dvh] overflow-y-auto rounded-lg border border-dashed border-input p-4"><Receipt sale={receipt} /></div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <PrintButton label="Print receipt" className="h-12" />
        <Button className="h-12" autoFocus onClick={onClose}>Next customer</Button>
      </div>
    </Modal>
  );
}
