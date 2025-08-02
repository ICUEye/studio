
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Lock } from 'lucide-react';
import { checkManagePassword } from '@/lib/actions';

export function ManageICUsButton() {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const router = useRouter();
    const { toast } = useToast();

    const handleAccess = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const { success } = await checkManagePassword(password);
        
        if (success) {
            setIsDialogOpen(false);
            router.push(`/icus/edit?password=${encodeURIComponent(password)}`);
        } else {
            setError('Incorrect password.');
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
                 <DialogHeader className="text-center items-center">
                    <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit mb-4">
                        <Lock className="text-primary h-10 w-10" />
                    </div>
                    <DialogTitle className="text-3xl font-headline">Management Access</DialogTitle>
                    <DialogDescription>
                       Enter the Master Password to manage ICUs.
                    </DialogDescription>
                </DialogHeader>
                 <form onSubmit={handleAccess} className="space-y-4">
                    <Input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Master Password"
                        autoFocus
                        aria-label="Master Password for management access"
                        className="text-lg py-6"
                    />
                    {error && <p className="text-sm text-destructive text-center">{error}</p>}
                    <Button type="submit" className="w-full text-lg py-6">Unlock</Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
