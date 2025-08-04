
import { notFound } from 'next/navigation';
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic'

function ICUPageInner({ icu }: { icu: any }) {
    return (
        <div className="flex flex-col h-full">
            <ICUPageContent initialIcu={icu} />
        </div>
    )
}

export default async function ICUPage({ params }: { params: { id: string } }) {
  const { id } = params;
  
  const { icu, error } = await getICUById(id);

  if (error || !icu) {
    return notFound();
  }

  return (
    <Suspense>
        <ICUPageInner icu={icu} />
    </Suspense>
  );
}
