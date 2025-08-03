

import { notFound } from 'next/navigation';
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { [key: string]: string | string[] | undefined } }) {
  const { id } = params;
  const token = searchParams?.token as string;
  
  // The access level is now handled by the token validation on the server, so we don't need to get it from searchParams here.
  
  if (!token) {
    return notFound();
  }

  const { icu, accessLevel, error } = await getICUById(id, token);

  if (error || !icu || !accessLevel) {
    // This will properly trigger the 404 page if the ICU doesn't exist or the token is invalid.
    return notFound();
  }

  return (
      <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel} token={token} />
  );
}
