
'use client';

import { useState, useEffect, use } from 'react';
import type { ICU } from '@/lib/types';
import { getICUById } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useSearchParams } from 'next/navigation';

// Helper component to resolve the params promise
function ICUPageContent({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const [icu, setIcu] = useState<ICU | null | undefined>(undefined);
  const [accessLevel, setAccessLevel] = useState<'none' | 'view' | 'edit'>('none');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchICU() {
      if (!id) return;
      setLoading(true);
      try {
        const fetchedIcu = await getICUById(id);
        setIcu(fetchedIcu);
        const passedAccessLevel = searchParams.get('accessLevel');
        if (passedAccessLevel === 'edit' || passedAccessLevel === 'view') {
            setAccessLevel(passedAccessLevel);
        } else {
            // This case should ideally not be hit if coming from the dialog
            setAccessLevel('none');
        }
      } catch (e) {
        setError('Failed to fetch ICU data.');
        setIcu(null);
      }
      setLoading(false);
    }
    fetchICU();
  }, [id, searchParams]);

  if (loading) {
    return (
        <div className="container mx-auto py-8 px-4 flex justify-center">
            <Card className="w-full max-w-4xl animate-pulse">
                <CardHeader>
                    <Skeleton className="h-8 w-3/4" />
                    <Skeleton className="h-4 w-1/2 mt-2" />
                </CardHeader>
                <CardContent className="space-y-4 mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </div>
                     <div className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
  }

  if (error || !icu) {
    return <div className="text-center py-16 text-destructive font-semibold">{error || 'ICU not found.'}</div>;
  }
  
  if (accessLevel === 'none') {
      return (
        <div className="container mx-auto py-8 px-4 flex justify-center items-center min-h-[calc(100vh-10rem)]">
          <Card className="w-full max-w-md shadow-2xl">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-headline mt-4">Access Denied</CardTitle>
              <CardDescription>Please access this ICU through the main dashboard.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <h2 className="text-4xl font-bold tracking-tight mb-6 font-headline">{icu.name}</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Halls</CardTitle>
                <CardDescription>Halls within this ICU.</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">Hall details will be displayed here.</p>
            </CardContent>
        </Card>
        <Card className="shadow-lg col-span-1 lg:col-span-2">
            <CardHeader>
                <CardTitle>Beds</CardTitle>
                <CardDescription>Patient and bed assignments.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Bed 1</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p><span className="font-semibold">Patient:</span> John Doe</p>
                            <p><span className="font-semibold">Age:</span> 65</p>
                        </CardContent>
                    </Card>
                    <Card>
                         <CardHeader>
                            <CardTitle className="text-lg">Bed 2</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <p><span className="font-semibold">Patient:</span> Jane Smith</p>
                            <p><span className="font-semibold">Age:</span> 48</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                           <CardTitle className="text-lg">Bed 3</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <p className="text-muted-foreground">Empty</p>
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
             {accessLevel === 'edit' && <CardFooter><Button>Manage Beds</Button></CardFooter>}
        </Card>
      </div>
    </div>
  );
}

export default function ICUPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ICUPageContent id={id} />;
}
