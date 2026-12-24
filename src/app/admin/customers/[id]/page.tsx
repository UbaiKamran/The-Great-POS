import { PartyDetail } from '@/components/parties/party-detail';

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  return <PartyDetail kind="customer" id={(await params).id} />;
}
