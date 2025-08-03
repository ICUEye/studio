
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

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { [key: string]: string | string[] | undefined } }) {
  const { id } = params;
  const token = searchParams.token as string | undefined;
  
  if (!token) {
    return notFound();
  }

  const { icu, accessLevel, error } = await getICUById(id, token);

  if (error || !icu || !accessLevel) {
    // We could show an error page here based on the `error` message
    return notFound();
  }

  return (
    <Suspense>
        <ICUPageInner icu={icu} accessLevel={accessLevel} token={token} />
    </Suspense>
  );
}
