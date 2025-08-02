
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { [key: string]: string | string[] | undefined } }) {
  const resolvedParams = await params;
  const { id } = resolvedParams;
  const icu = await getICUById(id);
  const resolvedSearchParams = await searchParams;
  const accessLevel = resolvedSearchParams?.accessLevel;

  if (!icu) {
    notFound();
  }

  const validAccessLevels = ['view', 'edit'];
  const hasValidAccess = typeof accessLevel === 'string' && validAccessLevels.includes(accessLevel);


  if (!hasValidAccess) {
       return (
        <div className="container mx-auto py-8 px-4 flex justify-center items-center min-h-[calc(100vh-10rem)]">
          <Card className="w-full max-w-md shadow-2xl">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-headline mt-4">Access Denied</CardTitle>
            </CardHeader>
          </Card>
        </div>
      );
  }
  
  return (
      <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel as 'view' | 'edit'} />
  );
}
