
import { getICUById } from '@/lib/actions';
import { ICUPageContent } from './_components/icu-page-content';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { notFound } from 'next/navigation';
import Header from '@/components/header';

export const dynamic = 'force-dynamic';

export default async function ICUPage({ params, searchParams }: { params: { id: string }, searchParams: { [key: string]: string | string[] | undefined } }) {
  const { id } = params;
  const icu = await getICUById(id);
  const accessLevel = searchParams.accessLevel;

  if (!icu) {
    notFound();
  }

  if (accessLevel !== 'edit' && accessLevel !== 'view') {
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
    <>
      <Header icuId={icu.id} icuName={icu.name} accessLevel={accessLevel as 'view' | 'edit'} />
      <main className="flex-1">
        <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel} />
      </main>
    </>
  );
}
