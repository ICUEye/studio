

import { getICUs, checkAdminPassword } from '@/lib/actions';
import { ICUList } from './_components/icu-list';
import { AddICUForm } from './_components/add-icu-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChangePasswordForm } from './_components/change-password-form';
import { redirect } from 'next/navigation';
import type { ICU } from '@/lib/types';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

async function ICUMasterList() {
    const icus: ICU[] = await getICUs();
    return <ICUList icus={icus} />
}

export default async function EditICUsPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined }}) {
  const password = searchParams?.password;

  if (typeof password !== 'string') {
    redirect('/icus?error=auth');
  }

  const passwordCheck = await checkAdminPassword(null, new FormData());
  // This is a bit of a hack since checkAdminPassword expects FormData, but we have the password directly
  const tempForm = new FormData();
  tempForm.append('password', password);
  const result = await checkAdminPassword(null, tempForm);

  if (!result.success) {
    redirect('/icus?error=auth');
  }

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex-1">
            <h2 className="text-3xl font-bold tracking-tight mb-2 font-headline">Manage ICUs</h2>
            <p className="text-muted-foreground">Add, update, or remove ICUs from the system.</p>
          </div>
        </div>
        
        <div className="space-y-12">
            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Add New ICU</CardTitle>
                </CardHeader>
                <CardContent>
                    <AddICUForm />
                </CardContent>
            </Card>
            
             <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Existing ICUs</CardTitle>
                </CardHeader>
                <CardContent>
                    <Suspense fallback={<div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>}>
                        <ICUMasterList />
                    </Suspense>
                </CardContent>
            </Card>

            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">System Settings</CardTitle>
                </CardHeader>
                <CardContent>
                    <ChangePasswordForm />
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
