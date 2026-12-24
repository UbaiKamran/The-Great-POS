import { PartyDetail } from '@/components/parties/party-detail';

export default async function SupplierPage({ params }: { params: Promise<{ id: string }> }) {
  return <PartyDetail kind="supplier" id={(await params).id} />;
}
