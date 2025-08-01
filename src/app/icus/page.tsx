
'use client';

import { getICUs } from '@/lib/actions';
import { ICUList } from './_components/icu-list';
import { AddICUForm } from './_components/add-icu-form';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ChangePasswordForm } from './_components/change-password-form';
import { useEffect, useState } from 'react';
import type { ICU } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';

function ICUDashboard({ icus }: { icus: ICU[] }) {
    const [password, setPassword] = useState('');
    const [selectedIcuId, setSelectedIcuId] = useState<string | null>(null);
    const [accessLevel, setAccessLevel] = useState<'view' | 'edit' | null>(null);
    const [error, setError] = useState('');
    const router = useRouter();

    const selectedIcu = icus.find(icu => icu.id === selectedIcuId);

    const handleAccess = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedIcu || !accessLevel) {
            setError('An unexpected error occurred.');
            return;
        }

        const correctPassword = accessLevel === 'edit' ? selectedIcu.editPassword : selectedIcu.peakPassword;

        if (password === correctPassword) {
            router.push(`/icus/${selectedIcu.id}?accessLevel=${accessLevel}`);
        } else {
            setError('Incorrect password.');
        }
    }

    const openDialog = (icuId: string, level: 'view' | 'edit') => {
        setSelectedIcuId(icuId);
        setAccessLevel(level);
        setError('');
        setPassword('');
    }
    
    if (icus.length === 0) {
        return <div className="text-center text-muted-foreground py-12">No ICUs available. Go to "Manage ICUs" to add one.</div>
    }

    return (
        <Dialog onOpenChange={(isOpen) => { if (!isOpen) setSelectedIcuId(null) }}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {icus.map((icu) => (
                    <Card key={icu.id} className="hover:shadow-xl transition-shadow duration-300">
                        <CardHeader>
                            <CardTitle>{icu.name}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground mb-4">Select access level to view details.</p>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                             <DialogTrigger asChild>
                                <Button variant="outline" onClick={() => openDialog(icu.id, 'view')}>Peak</Button>
                            </DialogTrigger>
                            <DialogTrigger asChild>
                                <Button onClick={() => openDialog(icu.id, 'edit')}>Edit</Button>
                            </DialogTrigger>
                        </CardFooter>
                    </Card>
                ))}
            </div>
            
            <DialogContent className="sm:max-w-md">
                 <DialogHeader className="text-center items-center">
                    <DialogTitle className="text-2xl font-headline mt-4">Enter Password</DialogTitle>
                    <DialogDescription>
                        To access {selectedIcu?.name} with {accessLevel} permissions.
                    </DialogDescription>
                </DialogHeader>
                 <form onSubmit={handleAccess} className="space-y-4">
                    <Input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        autoFocus
                        aria-label={`Password for ${accessLevel} access`}
                    />
                    {error && <p className="text-sm text-destructive text-center">{error}</p>}
                    <Button type="submit" className="w-full">Access</Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}


export default function ICUsPage() {
    const [icus, setIcus] = useState<ICU[] | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadICUs() {
            setLoading(true);
            const fetchedICUs = await getICUs();
            setIcus(fetchedICUs);
            setLoading(false);
        }
        loadICUs();
    }, []);

    return (
        <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-start mb-8">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight mb-2 font-headline">ICU Dashboard</h2>
                    <p className="text-muted-foreground">Select an ICU to view its status.</p>
                </div>
            </div>

            {loading && (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map(i => (
                        <Card key={i} className="animate-pulse">
                            <CardHeader><Skeleton className="h-7 w-3/5" /></CardHeader>
                            <CardContent><Skeleton className="h-4 w-4/5" /></CardContent>
                            <CardFooter className="flex justify-end gap-2">
                                <Skeleton className="h-10 w-20" />
                                <Skeleton className="h-10 w-20" />
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}

            {!loading && icus && <ICUDashboard icus={icus} />}
        </div>
    );
}
