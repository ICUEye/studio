
'use client';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { useState } from 'react';
import type { ICU } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { getICUById, authenticateICU } from '@/lib/actions';
import { ICUDetailsDialog } from './icu-details-dialog';

function IcuCard({ icu, onIcuUpdated }: { icu: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>, onIcuUpdated: () => void; }) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
    const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
    const [selectedIcu, setSelectedIcu] = useState<ICU | null>(null);
    const [accessLevel, setAccessLevel] = useState<'view' | 'edit'>('view');
    const [sessionToken, setSessionToken] = useState<string | null>(null);

    const handleAccess = async (e: React.FormEvent) => {
        e.preventDefault();

        const authResult = await authenticateICU(icu.id, password);

        if (authResult.success && authResult.token) {
            const { icu: fullIcu, accessLevel, error } = await getICUById(icu.id, authResult.token);
            if (error) {
                setError(error);
                return;
            }
            if (fullIcu && accessLevel) {
                setSelectedIcu(fullIcu);
                setAccessLevel(accessLevel);
                setSessionToken(authResult.token);
                setIsAuthDialogOpen(false);
                setIsDetailsDialogOpen(true);
            } else {
                 setError('Could not fetch ICU details.');
            }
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
    
    const onDetailsOpenChange = (open: boolean) => {
        if (!open) {
            setSelectedIcu(null);
            setSessionToken(null);
            onIcuUpdated();
        }
        setIsDetailsDialogOpen(open);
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

            {selectedIcu && sessionToken && (
                <ICUDetailsDialog 
                    icu={selectedIcu}
                    accessLevel={accessLevel}
                    token={sessionToken}
                    open={isDetailsDialogOpen}
                    onOpenChange={onDetailsOpenChange}
                />
            )}
        </>
    );
}


export function ICUDashboard({ icus, onIcuUpdated }: { icus: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[], onIcuUpdated: () => void }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {icus.map((icu) => (
                <IcuCard key={icu.id} icu={icu} onIcuUpdated={onIcuUpdated} />
            ))}
        </div>
    );
}
