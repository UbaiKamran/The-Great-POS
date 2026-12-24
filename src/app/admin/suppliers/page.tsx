import { PartyList, type PartyListParams } from '@/components/parties/party-list';

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<PartyListParams> }) {
  return <PartyList kind="supplier" params={await searchParams} />;
}
