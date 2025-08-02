

'use client';

import { getICUById } from '@/lib/actions';
import { notFound, useRouter, useSearchParams } from 'next/navigation';
import { HallsBedsManagementDialog } from '../_components/halls-beds-management-dialog';
import { useEffect, useState } from 'react';
import type { ICU } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useParams } from 'next/navigation';

export default function ICUManagerPage() {
  const [icu, setIcu] = useState<ICU | null>(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState('');
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const id = params.id as string;

  useEffect(() => {
    async function fetchIcu() {
      if (!id) return;
      const fetchedIcu = await getICUById(id);
      if (!fetchedIcu) {
        notFound();
      }
      setIcu(fetchedIcu);
      setLoading(false);
    }
    fetchIcu();
  }, [id]);

  useEffect(() => {
    const preAuthPassword = searchParams.get('password');
    if(preAuthPassword){
      checkPassword(preAuthPassword);
    }
  }, [searchParams]);

  const checkPassword = async (pass: string) => {
    if (!icu) return false;
    const success = pass === icu.supervisorPassword;
    if(success) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError('Incorrect Supervisor password.');
      setIsAuthenticated(false);
    }
    return success;
  }

  const handleAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    await checkPassword(password);
  }

  if (loading) {
    return (
        <div className="container mx-auto py-8">
          <h1 className="text-2xl font-bold">Loading ICU Manager...</h1>
          <p>Please wait a moment.</p>
        </div>
      );
  }

  if (!icu) {
    return notFound();
  }

  if (!isAuthenticated) {
     return (
        <div className="container mx-auto flex items-center justify-center py-12">
           <div className="w-full max-w-md">
            <form onSubmit={handleAccess} className="space-y-4 border p-8 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-center">Supervisor Access Required</h2>
                <p className="text-muted-foreground text-center">Enter the Supervisor password to manage this ICU.</p>
                <div className="space-y-2">
                    <Label htmlFor="password">Supervisor Password</Label>
                    <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoFocus
                    />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full">
                Access Manager
                </Button>
            </form>
           </div>
        </div>
     )
  }

  return (
    <div className="container mx-auto py-8">
      <HallsBedsManagementDialog icuId={id} onDialogClose={() => router.refresh()}>
        <div className="p-4 border-2 border-dashed rounded-lg text-center">
            <p className="text-muted-foreground">The management interface is now within this component.</p>
        </div>
      </HallsBedsManagementDialog>
    </div>
  );
}
