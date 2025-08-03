
'use client';

import { Suspense, useCallback } from 'react';
import type { ICU } from '@/lib/types';
import { getICUs } from '@/lib/actions';
import { AddICUForm } from './add-icu-form';
import { ChangePasswordForm } from './change-password-form';
import { ICUList } from './icu-list';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
                <DialogTitle className="text-3xl font-bold tracking-tight mb-2 font-headline">Manage ICUs</DialogTitle>
                <DialogDescription>Add, update, or remove ICUs from the system.</DialogDescription>
            </DialogHeader>
             <div className="py-4">
                 <Tabs defaultValue="existing" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="existing">Existing ICUs</TabsTrigger>
                        <TabsTrigger value="add">Add New ICU</TabsTrigger>
                        <TabsTrigger value="settings">System Settings</TabsTrigger>
                    </TabsList>
                    <TabsContent value="existing" className="mt-4">
                        <Suspense fallback={<div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>}>
                            <ICUMasterList />
                        </Suspense>
                    </TabsContent>
                    <TabsContent value="add" className="mt-4">
                         <AddICUForm />
                    </TabsContent>
                    <TabsContent value="settings" className="mt-4">
                        <ChangePasswordForm />
                    </TabsContent>
                </Tabs>
            </div>
        </DialogContent>
    </Dialog>
  );
}
