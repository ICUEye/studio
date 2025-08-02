
'use client';

import type { ICU } from '@/lib/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ICUPageContent } from './icu-page-content-dialog';

export function ICUDetailsDialog({ 
    icu, 
    open, 
    onOpenChange, 
    accessLevel, 
    token 
}: { 
    icu: ICU, 
    open: boolean, 
    onOpenChange: (open: boolean) => void, 
    accessLevel: 'view' | 'edit',
    token: string 
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-7xl h-[95vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>{icu.name}</DialogTitle>
                </DialogHeader>
                <div className="flex-grow overflow-hidden">
                    <ICUPageContent initialIcu={icu} initialAccessLevel={accessLevel} token={token} />
                </div>
            </DialogContent>
        </Dialog>
    );
}
