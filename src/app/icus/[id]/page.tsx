

import { notFound } from 'next/navigation';
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';
import Header from '@/components/header';

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { [key: string]: string | string[] | undefined } }) {
  const { id } = params;
  const token = searchParams?.token as string;
  
  if (!token) {
    return notFound();
  }

  const { icu, accessLevel, error } = await getICUById(id, token);

  if (error || !icu || !accessLevel) {
    return notFound();
  }

  return (
    <div className="flex flex-col h-full">
        <Header icuName={icu.name} />
        <div className="flex-grow">
          <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel} token={token} />
        </div>
    </div>
  );
}
