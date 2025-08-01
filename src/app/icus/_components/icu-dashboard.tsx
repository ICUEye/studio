
'use client';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { useState } from 'react';
import type { ICU } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';

export function ICUDashboard({ icus }: { icus: ICU[] }) {
    const [password, setPassword] = useState('');
    const [selectedIcuId, setSelectedIcuId] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const router = useRouter();

    const selectedIcu = icus.find(icu => icu.id === selectedIcuId);

    const handleAccess = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedIcu) {
            setError('An unexpected error occurred.');
            return;
        }

        let level: 'view' | 'edit' | null = null;
        if (password === selectedIcu.editPassword) {
            level = 'edit';
        } else if (password === selectedIcu.peakPassword) {
            level = 'view';
        }
        
        if (level) {
            setIsDialogOpen(false);
            router.push(`/icus/${selectedIcu.id}?accessLevel=${level}`);
        } else {
            setError('Incorrect password.');
        }
    }

    const openDialog = (icuId: string) => {
        setSelectedIcuId(icuId);
        setError('');
        setPassword('');
        setIsDialogOpen(true);
    }

    return (
        <Dialog open={isDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) setSelectedIcuId(null); setIsDialogOpen(isOpen); }}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {icus.map((icu) => (
                    <DialogTrigger asChild key={icu.id}>
                        <Card onClick={() => openDialog(icu.id)} className="hover:shadow-xl transition-shadow duration-300 cursor-pointer">
                            <CardHeader>
                                <CardTitle>{icu.name}</CardTitle>
                            </CardHeader>
                        </Card>
                    </DialogTrigger>
                ))}
            </div>
            
            <DialogContent className="sm:max-w-md">
                 <DialogHeader className="text-center items-center">
                    <DialogTitle className="text-2xl font-headline mt-4">Enter Password</DialogTitle>
                    <DialogDescription>
                        To access {selectedIcu?.name}.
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
    );
}
