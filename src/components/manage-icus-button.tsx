

'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { checkManagePassword } from '@/lib/actions';
import { Lock } from 'lucide-react';

export function ManageICUsButton() {
    const router = useRouter();
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleAccess = async (e: React.FormEvent) => {
        e.preventDefault();
        const { success } = await checkManagePassword(password);
        if (success) {
            setIsDialogOpen(false);
            router.push(`/icus/edit?password=${encodeURIComponent(password)}`);
        } else {
            setError('Incorrect password. Please try again.');
        }
    }

    const onOpenChange = (open: boolean) => {
        if (!open) {
            setError('');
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
                <form onSubmit={handleAccess} className="space-y-6">
                    <div className="space-y-2">
                        <Input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            autoFocus
                            required
                            className="text-lg py-6"
                        />
                    </div>
                    {error && <p className="text-sm text-destructive text-center pt-2">{error}</p>}
                    <Button type="submit" className="w-full text-lg py-6">
                        Unlock
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
