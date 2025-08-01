
'use client';

import { getICUs } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from '@/components/ui/input';
import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ICU } from '@/lib/types';
import Link from 'next/link';

export default function ICUsPage() {
  const [icus, setIcus] = useState<ICU[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchICUs() {
      const fetchedIcus = await getICUs();
      setIcus(fetchedIcus);
      setLoading(false);
    }
    fetchICUs();
  }, []);

  if (loading) {
      return (
        <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold tracking-tight mb-8 text-center font-headline">Available ICUs</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                        <CardHeader>
                            <div className="h-6 bg-muted rounded w-3/4"></div>
                        </CardHeader>
                        <CardContent>
                             <div className="h-4 bg-muted rounded w-1/2"></div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
      )
  }

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <h2 className="text-3xl font-bold tracking-tight mb-8 text-center font-headline">Available ICUs</h2>
      {icus.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {icus.map((icu) => (
            <ICUCard key={icu.id} icu={icu} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-card rounded-lg shadow-md">
          <h3 className="text-xl font-semibold">No ICUs Found</h3>
          <p className="text-muted-foreground text-md mt-2">Get started by adding your first ICU.</p>
          <Button asChild className="mt-6">
            <Link href="/icus/edit">Add an ICU</Link>
          </Button>
        </div>
      )}
    </div>
  );
}


function ICUCard({ icu }: { icu: ICU }) {
    const [isOpen, setIsOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
  
    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
      
        if (password === icu.editPassword || password === icu.peakPassword) {
            setError('');
            setPassword('');
            setIsOpen(false);
            // Programmatically open the link in a new tab
            window.open(`/icus/${icu.id}?accessLevel=${password === icu.editPassword ? 'edit' : 'view'}`, '_blank');
        } else {
            setError('Incorrect password.');
        }
    };
  
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Card className="flex flex-col h-full w-full cursor-pointer transform hover:scale-105 transition-transform duration-300 ease-in-out rounded-lg shadow-lg hover:shadow-2xl overflow-hidden">
                    <CardHeader>
                        <CardTitle className="text-lg font-medium font-headline">{icu.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-grow flex items-end">
                        <p className="text-sm text-muted-foreground">Click to access this ICU unit.</p>
                    </CardContent>
                </Card>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader className="text-center items-center">
                    <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
                        <Lock className="text-primary h-8 w-8"/>
                    </div>
                    <DialogTitle className="text-2xl font-headline mt-4">Access Required</DialogTitle>
                    <DialogDescription>Enter the password for {icu.name}</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleLogin} className="space-y-4">
                <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    autoFocus
                    aria-label="Password for ICU access"
                />
                {error && <p className="text-sm text-destructive text-center">{error}</p>}
                <Button type="submit" className="w-full">Unlock</Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
