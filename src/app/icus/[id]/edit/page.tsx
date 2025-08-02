
'use client';

import { getICUById } from '@/lib/actions';
import { notFound, useRouter } from 'next/navigation';
import { HallsBedsManagementDialog } from '../_components/halls-beds-management-dialog';
import { useEffect, useState } from 'react';
import type { ICU } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function ICUManagerPage({ params }: { params: { id: string } }) {
  const [icu, setIcu] = useState<ICU | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { id } = params;

  useEffect(() => {
    if (!id) return;
    async function fetchIcu() {
      const fetchedIcu = await getICUById(id);
      if (!fetchedIcu) {
        notFound();
      }
      setIcu(fetchedIcu);
      setLoading(false);
    }
    fetchIcu();
  }, [id]);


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

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <h1 className="text-3xl font-bold">ICU Manager: {icu.name}</h1>
      </div>
      <HallsBedsManagementDialog icuId={id} onDialogClose={() => router.refresh()}>
        <div className="p-4 border-2 border-dashed rounded-lg text-center">
            <p className="text-muted-foreground">The management interface is now within this component.</p>
            <p>Clicking this will not open a new dialog as it is already presented.</p>
        </div>
      </HallsBedsManagementDialog>
    </div>
  );
}

    