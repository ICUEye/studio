
'use client';

import { Suspense, useCallback } from 'react';
import type { ICU } from '@/lib/types';
import { getICUs } from '@/lib/actions';
import { AddICUForm } from './add-icu-form';
import { ChangePasswordForm } from './change-password-form';
import { ICUList } from './icu-list';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useEffect, useState } from 'react';

function ICUMasterList() {
    const [icus, setIcus] = useState<ICU[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchIcus = useCallback(() => {
        setLoading(true);
        getICUs().then(data => {
            setIcus(data);
            setLoading(false);
        });
    }, []);

    useEffect(() => {
        fetchIcus();
    }, [fetchIcus]);
    
    if (loading) {
        return <div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
    }

    return <ICUList icus={icus} onIcuChange={fetchIcus} />
}


export function ICUEditDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
                <DialogTitle className="text-3xl font-bold tracking-tight mb-2 font-headline">Manage ICUs</DialogTitle>
                <DialogDescription>Add, update, or remove ICUs from the system.</DialogDescription>
            </DialogHeader>
             <div className="space-y-12 py-4">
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
        </DialogContent>
    </Dialog>
  );
}
