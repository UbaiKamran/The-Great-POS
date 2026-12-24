import { PartyList, type PartyListParams } from '@/components/parties/party-list';

export default async function CustomersPage({ searchParams }: { searchParams: Promise<PartyListParams> }) {
  return <PartyList kind="customer" params={await searchParams} />;
}
