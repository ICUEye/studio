

import { notFound } from 'next/navigation';
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { [key: string]: string | string[] | undefined } }) {
  const { id } = params;
  const token = searchParams?.token as string;
  const accessLevel = (searchParams?.accessLevel || 'view') as 'view' | 'edit';
  
  if (!token) {
    return notFound();
  }

  const { icu, error } = await getICUById(id, token);

  if (error || !icu) {
    // You might want to show a specific error page or a message
    // For now, we just show not found
    return notFound();
  }

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 h-[calc(100vh-4rem)]">
      <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel} token={token} />
    </div>
  );
}

