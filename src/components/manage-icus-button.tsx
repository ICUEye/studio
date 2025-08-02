
'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useState, useActionState, useEffect } from 'react';
import { checkAdminPassword } from '@/lib/actions';
import { Lock } from 'lucide-react';
import { useFormStatus } from 'react-dom';

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" className="w-full text-lg py-6" disabled={pending}>
            {pending ? 'Unlocking...' : 'Unlock'}
        </Button>
    )
}

export function ManageICUsButton() {
    const router = useRouter();
    const [state, formAction] = useActionState(checkAdminPassword, { success: false });
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [password, setPassword] = useState('');

    useEffect(() => {
        if (state.success) {
            setIsDialogOpen(false);
            router.push(`/icus/edit?password=${encodeURIComponent(password)}`);
        }
    }, [state.success, router, password]);

    const onOpenChange = (open: boolean) => {
        if (!open) {
            setPassword('');
        }
        setIsDialogOpen(open);
    }

    return (
        <Dialog open={isDialogOpen} onOpenChange={onOpenChange}>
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
                <form action={(formData) => { setPassword(formData.get('password') as string); formAction(formData); }} className="space-y-6">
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
    );
}
