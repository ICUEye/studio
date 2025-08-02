

'use client';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { useState } from 'react';
import type { ICU } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { authenticateICU } from '@/lib/actions';
import { useRouter } from 'next/navigation';

function IcuCard({ icu }: { icu: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>}) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
    const router = useRouter();

    const handleAccess = async (e: React.FormEvent) => {
        e.preventDefault();

        const authResult = await authenticateICU(icu.id, password);

        if (authResult.success && authResult.token) {
           router.push(`/icus/${icu.id}?token=${authResult.token}&accessLevel=${authResult.accessLevel}`);
        } else {
            setError(authResult.error || 'Incorrect password.');
        }
    }

    const onAuthOpenChange = (open: boolean) => {
        if (!open) {
            setError('');
            setPassword('');
        }
        setIsAuthDialogOpen(open);
    }
    
    return (
        <>
            <Dialog open={isAuthDialogOpen} onOpenChange={onAuthOpenChange}>
                <DialogTrigger asChild>
                    <Card className="hover:shadow-xl transition-shadow duration-300 cursor-pointer">
                        <CardHeader>
                            <CardTitle>{icu.name}</CardTitle>
                        </CardHeader>
                    </Card>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader className="text-center items-center">
                        <DialogTitle className="text-2xl font-headline mt-4">Enter Password</DialogTitle>
                        <DialogDescription>
                            To access {icu.name}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAccess} className="space-y-4">
                        <Input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Password"
                            autoFocus
                            aria-label="Password for ICU access"
                        />
                        {error && <p className="text-sm text-destructive text-center">{error}</p>}
                        <Button type="submit" className="w-full">Access</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}


export function ICUDashboard({ icus }: { icus: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[] }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {icus.map((icu) => (
                <IcuCard key={icu.id} icu={icu} />
            ))}
        </div>
    );
}
