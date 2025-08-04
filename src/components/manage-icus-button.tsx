

'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useState, useEffect } from 'react';
import { checkAdminPassword } from '@/lib/actions';
import { Lock } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import { ICUEditDialog } from '@/app/icus/edit/_components/icu-edit-dialog';

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" className="w-full text-lg py-6" disabled={pending}>
            {pending ? 'Unlocking...' : 'Unlock'}
        </Button>
    )
}

export function ManageICUsButton() {
    const [state, setState] = useState({ success: false, error: '' });
    const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

    useEffect(() => {
        if (state.success) {
            setIsAuthDialogOpen(false);
            setIsEditDialogOpen(true);
        }
    }, [state.success]);
    
    const onAuthOpenChange = (open: boolean) => {
        setIsAuthDialogOpen(open);
        if(!open) {
            setState({ success: false, error: ''});
        }
    }
    
    const onEditOpenChange = (open: boolean) => {
        setIsEditDialogOpen(open)
        if (!open) {
            setState({ success: false, error: '' });
        }
    }

    const formAction = async (formData: FormData) => {
        const result = await checkAdminPassword(formData);
        setState(result);
    }

    return (
        <>
        <Dialog open={isAuthDialogOpen} onOpenChange={onAuthOpenChange}>
            <DialogTrigger asChild>
                <Button variant="outline">Manage ICUs</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader className="text-center">
                    <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit mb-4">
                        <Lock className="text-primary h-10 w-10" />
                    </div>
                    <DialogTitle className="text-3xl font-headline">Admin Access</DialogTitle>
                    <DialogDescription>Enter the Admin Password to manage ICUs.</DialogDescription>
                </DialogHeader>
                <form action={formAction} className="space-y-6">
                    <div className="space-y-2">
                        <Input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="Enter your password"
                            autoFocus
                            required
                            className="text-lg py-6"
                        />
                    </div>
                    {state.error && <p className="text-sm text-destructive text-center pt-2">{state.error}</p>}
                    <SubmitButton />
                </form>
            </DialogContent>
        </Dialog>

        {isEditDialogOpen && <ICUEditDialog open={isEditDialogOpen} onOpenChange={onEditOpenChange} />}
        </>
    );
}
