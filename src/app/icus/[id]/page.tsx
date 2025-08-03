
import { notFound } from 'next/navigation';
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { token?: string } }) {
  const { id } = params;
  const token = searchParams.token;
  
  if (!token) {
    return notFound();
  }

  const { icu, accessLevel, error } = await getICUById(id, token);

  if (error || !icu || !accessLevel) {
    // We could show an error page here based on the `error` message
    return notFound();
  }

  return (
    <div className="flex flex-col h-full">
        <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel} token={token} />
    </div>
  );
}
