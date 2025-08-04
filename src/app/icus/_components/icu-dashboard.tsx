
'use client';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import type { ICU } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useState, useEffect } from 'react';
import { authenticateICU } from '@/lib/actions';
import { useFormStatus } from 'react-dom';
import { Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" className="w-full text-lg py-6" disabled={pending}>
            {pending ? 'Unlocking...' : 'Unlock'}
        </Button>
    )
}

function IcuCard({ icu }: { icu: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>}) {
    const [state, setState] = useState<{ success: boolean; error?: string; token?: string }>({ success: false });
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        if (state.success && state.token) {
            router.push(`/icus/${icu.id}?token=${state.token}`);
        } else if (state.error) {
            toast({
                title: "Authentication Failed",
                description: state.error,
                variant: "destructive",
            });
            setState({ success: false }); // Reset error to avoid showing toast again
        }
    }, [state, icu.id, router, toast]);

    const formAction = async (formData: FormData) => {
        const result = await authenticateICU(state, formData);
        setState(result);
    };
    
    return (
         <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                <Card className="hover:shadow-xl transition-shadow duration-300 cursor-pointer">
                    <CardHeader>
                        <CardTitle>{icu.name}</CardTitle>
                    </CardHeader>
                </Card>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader className="text-center">
                    <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit mb-4">
                        <Lock className="text-primary h-10 w-10" />
                    </div>
                    <DialogTitle className="text-3xl font-headline">{icu.name}</DialogTitle>
                    <DialogDescription>Enter the password for this ICU to continue.</DialogDescription>
                </DialogHeader>
                <form action={formAction} className="space-y-6">
                    <input type="hidden" name="icuId" value={icu.id} />
                    <div className="space-y-2">
                        <Input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="Enter password"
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

export function ICUDashboard({ icus }: { icus: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[] }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {icus.map((icu) => (
                <IcuCard key={icu.id} icu={icu} />
            ))}
        </div>
    );
}
