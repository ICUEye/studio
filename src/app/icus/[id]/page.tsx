'use client';

import { useState, useEffect } from 'react';
import type { ICU } from '@/lib/types';
import { getICUById } from '@/lib/actions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function ICUPage({ params }: { params: { id: string } }) {
  const [icu, setIcu] = useState<ICU | null | undefined>(undefined);
  const [accessLevel, setAccessLevel] = useState<'none' | 'view' | 'edit'>('none');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchICU() {
      setLoading(true);
      try {
        const fetchedIcu = await getICUById(params.id);
        setIcu(fetchedIcu);
      } catch (e) {
        setError('Failed to fetch ICU data.');
        setIcu(null);
      }
      setLoading(false);
    }
    fetchICU();
  }, [params.id]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!icu) return;

    if (password === icu.editPassword) {
      setAccessLevel('edit');
      setError('');
    } else if (password === icu.peakPassword) {
      setAccessLevel('view');
      setError('');
    } else {
      setError('Incorrect password.');
    }
    setPassword('');
  };

  if (loading) {
    return (
        <div className="container mx-auto py-8 px-4 flex justify-center">
            <Card className="w-full max-w-md animate-pulse">
                <CardHeader>
                    <Skeleton className="h-8 w-3/4" />
                    <Skeleton className="h-4 w-1/2 mt-2" />
                </CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </CardContent>
            </Card>
        </div>
    );
  }

  if (!icu) {
    return <div className="text-center py-16 text-destructive font-semibold">{error || 'ICU not found.'}</div>;
  }

  if (accessLevel === 'none') {
    return (
      <div className="container mx-auto py-8 px-4 flex justify-center items-center min-h-[calc(100vh-10rem)]">
        <Card className="w-full max-w-md shadow-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
                <Lock className="text-primary h-8 w-8"/>
            </div>
            <CardTitle className="text-2xl font-headline mt-4">Access Required</CardTitle>
            <CardDescription>Enter the password for {icu.name}</CardDescription>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="bg-accent/20 border-l-4 border-primary p-4 rounded-lg mb-8 shadow">
        <p className="text-lg">Access Level: <span className="capitalize font-bold text-primary">{accessLevel} Mode</span></p>
      </div>
      <h2 className="text-4xl font-bold tracking-tight mb-6 font-headline">{icu.name}</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Patient Vitals</CardTitle>
                <CardDescription>Real-time monitoring of patient status.</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">Patient vitals will be displayed here.</p>
            </CardContent>
            {accessLevel === 'edit' && <CardFooter><Button>Edit Vitals</Button></CardFooter>}
        </Card>
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Medication Schedule</CardTitle>
                <CardDescription>Current medication regimen and history.</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">Medication schedule will be shown here.</p>
            </CardContent>
             {accessLevel === 'edit' && <CardFooter><Button>Update Schedule</Button></CardFooter>}
        </Card>
      </div>
    </div>
  );
}
