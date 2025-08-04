
import { notFound } from 'next/navigation';
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic'

function ICUPageInner({ icu, accessLevel }: { icu: any, accessLevel: 'view' | 'edit' }) {
    return (
        <div className="flex flex-col h-full">
            <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel} />
        </div>
    )
}

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { access?: 'view' | 'edit' } }) {
  const { icu, error } = await getICUById(params.id);
  const accessLevel = searchParams.access === 'edit' ? 'edit' : 'view';

  if (error || !icu) {
    return notFound();
  }

  return (
    <Suspense>
        <ICUPageInner icu={icu} accessLevel={accessLevel} />
    </Suspense>
  );
}
