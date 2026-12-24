import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/form-fields';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { createClient } from '@/lib/supabase/server';
import { saveSettings } from './actions';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: s } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
  return (
    <>
      <PageHeader title="Shop settings" description="These details appear on every receipt." />
      <Panel className="max-w-2xl">
        <ActionForm action={saveSettings} submitLabel="Save settings" successMessage="Settings saved">
          <Field label="Shop name" name="business_name" defaultValue={s?.business_name} required maxLength={120} />
          <Field label="Address" name="address" defaultValue={s?.address ?? ''} maxLength={255} />
          <Field label="Phone" name="phone" defaultValue={s?.phone ?? ''} maxLength={60} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sales tax (%)" name="tax_percent" type="number" min="0" max="100" step="0.01" required
              defaultValue={(s?.tax_rate_bps ?? 0) / 100} hint="Added on top of prices. Use 0 if your prices include tax." />
            <Field label="Invoice prefix" name="invoice_prefix" defaultValue={s?.invoice_prefix ?? 'INV-'} required maxLength={10}
              hint="Used for new invoices only." />
          </div>
          <Field label="Message at the bottom of receipts" name="receipt_footer" defaultValue={s?.receipt_footer ?? ''} maxLength={255} />
        </ActionForm>
      </Panel>
    </>
  );
}
