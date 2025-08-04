
import { notFound } from 'next/navigation';
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic'

function ICUPageInner({ icu, accessLevel, token }: { icu: any, accessLevel: 'view' | 'edit', token: string }) {
    return (
        <div className="flex flex-col h-full">
            <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel} token={token} />
        </div>
    )
}

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { token?: string } }) {
  const { id } = params;
  const token = searchParams.token;

  if (!token) {
    return notFound();
  }
  
  const { icu, error, accessLevel } = await getICUById(id, token);

  if (error || !icu || !accessLevel) {
    return notFound();
  }

  return (
    <Suspense>
        <ICUPageInner icu={icu} accessLevel={accessLevel} token={token} />
    </Suspense>
  );
}
