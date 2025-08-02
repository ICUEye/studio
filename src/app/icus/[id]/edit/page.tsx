
import { getICUById } from '@/lib/actions';
import IcuManagerPage from '@/app/icu-manager/page-content';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function EditICUPage({ params }: { params: { id: string } }) {
  const icu = await getICUById(params.id);

  if (!icu) {
    notFound();
  }

  return <IcuManagerPage initialIcu={icu} />;
}
