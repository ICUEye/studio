
import { notFound } from 'next/navigation';
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic'

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { access?: 'view' | 'edit' } }) {
  const { icu, error } = await getICUById(params.id);
  const accessLevel = searchParams.access === 'edit' ? 'edit' : 'view';

  if (error || !icu) {
    return notFound();
  }

  return (
    <Suspense>
        <div className="flex flex-col h-full">
            <ICUPageContent key={icu.id} initialIcu={icu} accessLevel={accessLevel} />
        </div>
    </Suspense>
  );
}

    