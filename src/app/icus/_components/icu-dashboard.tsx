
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
        <Button type="submit" className="w-full" disabled={pending}>
            {pending ? 'Unlocking...' : 'Unlock'}
        </Button>
    )
}

function IcuCard({ icu }: { icu: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>}) {
    const [state, setState] = useState<{ success: boolean; error?: string; redirectUrl?: string }>({ success: false });
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        if (state.success && state.redirectUrl) {
            router.push(state.redirectUrl);
        } else if (state.error) {
            toast({
                title: "Authentication Failed",
                description: state.error,
                variant: "destructive",
            });
            setState({ success: false }); // Reset error to avoid showing toast again
        }
    }, [state, router, toast]);

    const formAction = async (formData: FormData) => {
        const result = await authenticateICU(formData);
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
            <DialogContent className="sm:max-w-xs">
                <DialogHeader className="text-center">
                     <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit mb-2">
                        <Lock className="text-primary h-6 w-6" />
                    </div>
                    <DialogTitle className="text-2xl font-bold">{icu.name}</DialogTitle>
                    <DialogDescription>Enter the password to access this ICU.</DialogDescription>
                </DialogHeader>
                <form action={formAction} className="space-y-4">
                    <input type="hidden" name="icuId" value={icu.id} />
                    <div className="space-y-1">
                        <Input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="Password"
                            autoFocus
                            required
                            className="text-center"
                        />
                         {state.error && <p className="text-xs text-destructive text-center pt-1">{state.error}</p>}
                    </div>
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
