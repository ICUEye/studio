
'use client';

import { getICUs } from '@/lib/actions';
import { ICUDashboard } from './_components/icu-dashboard';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useState, useEffect, useCallback } from 'react';
import type { ICU } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

export default function ICUsPage() {
  const [icus, setIcus] = useState<Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIcus = useCallback(async () => {
    setLoading(true);
    const icusData = await getICUs();
    setIcus(icusData);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchIcus();
  }, [fetchIcus]);


  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {loading ? (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
           </div>
        ) : icus.length > 0 ? (
          <ICUDashboard icus={icus} onIcuUpdated={fetchIcus} />
        ) : (
          <Card>
            <CardHeader>
                <CardTitle>No ICUs Available</CardTitle>
                <CardDescription>
                    There are no ICUs configured in the system. Please go to the management page to add one.
                </CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </div>
  );
}
