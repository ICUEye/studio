

import { getICUs } from '@/lib/actions';
import { ICUDashboard } from './_components/icu-dashboard';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import type { ICU } from '@/lib/types';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ManageICUsButton } from '@/components/manage-icus-button';
import Header from '@/components/header';

function ICUListSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
        </div>
    );
}

async function ICUsList() {
  const icus: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[] = await getICUs();

  return (
    icus.length > 0 ? (
      <ICUDashboard icus={icus} />
    ) : (
      <Card>
        <CardHeader>
            <CardTitle>No ICUs Available</CardTitle>
            <CardDescription>
                There are no ICUs configured in the system. Please go to the management page to add one.
            </CardDescription>
        </CardHeader>
      </Card>
    )
  );
}

export default function ICUsPage() {
  return (
    <>
      <Header actions={<ManageICUsButton />} />
      <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-6">
              <h1 className="text-3xl font-bold tracking-tight">ICU Dashboard</h1>
          </div>
          <Suspense fallback={<ICUListSkeleton />}>
            <ICUsList />
          </Suspense>
        </div>
      </div>
    </>
  );
}
