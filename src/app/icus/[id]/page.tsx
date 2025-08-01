
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ICU, Hall, Bed, Patient } from '@/lib/types';
import { getICUById } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useSearchParams } from 'next/navigation';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PatientDetailsDialog } from './_components/patient-details-dialog';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';


// Helper component to resolve the params promise
function ICUPageContent({ id, onDataLoad }: { id: string, onDataLoad: (icu: ICU | null) => void }) {
  const searchParams = useSearchParams();
  const [icu, setIcu] = useState<ICU | null | undefined>(undefined);
  const [accessLevel, setAccessLevel] = useState<'none' | 'view' | 'edit'>('none');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);

  const fetchICU = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const fetchedIcu = await getICUById(id);
      setIcu(fetchedIcu);
      onDataLoad(fetchedIcu);
      const passedAccessLevel = searchParams.get('accessLevel');
      if (passedAccessLevel === 'edit' || passedAccessLevel === 'view') {
          setAccessLevel(passedAccessLevel);
      } else {
          setAccessLevel('none');
      }
    } catch (e) {
      setError('Failed to fetch ICU data.');
      setIcu(null);
      onDataLoad(null);
    }
    setLoading(false);
  }, [id, searchParams, onDataLoad]);

  useEffect(() => {
    fetchICU();
  }, [fetchICU]);

  const handleBedClick = (bed: Bed) => {
    if (accessLevel === 'edit') {
      if (!bed.patient) {
        // Create a new empty patient object for the dialog
        const newPatient: Patient = {
          id: '',
          name: '',
          age: 0,
        };
        setSelectedBed({ ...bed, patient: newPatient });
      } else {
        setSelectedBed(bed);
      }
    }
  }
  
  const handleDialogChange = async (open: boolean) => {
    if (!open) {
      setSelectedBed(null);
      // Refetch data when dialog closes to see updates
      await fetchICU();
    }
  }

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
            </CardHeader>
          </Card>
        </div>
      );
  }

  const defaultActiveHalls = icu.halls?.map(hall => hall.id) || [];

  return (
    <div className="container mx-auto py-8 px-4">
      <h2 className="text-4xl font-bold tracking-tight mb-6 font-headline">{icu.name}</h2>
      
      <div className="space-y-8">
        {!icu.halls || icu.halls.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No Halls</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">There are no halls configured for this ICU.</p>
            </CardContent>
          </Card>
        ) : (
          <Accordion type="multiple" defaultValue={defaultActiveHalls} className="w-full">
            {icu.halls.map((hall: Hall) => (
              <AccordionItem value={hall.id} key={hall.id}>
                <AccordionTrigger className="text-2xl font-semibold hover:no-underline">
                  {hall.name}
                </AccordionTrigger>
                <AccordionContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pt-4">
                    {hall.beds.map((bed: Bed) => (
                      <Card 
                        key={bed.id} 
                        className={cn(
                            'transition-shadow relative overflow-hidden',
                            accessLevel === 'edit' ? 'cursor-pointer hover:shadow-lg' : '',
                            !bed.patient && 'bg-muted/50'
                        )}
                        onClick={() => handleBedClick(bed)}
                      >
                         {bed.status && (
                             <div className={cn(
                                'absolute left-0 top-0 bottom-0 w-8 flex items-center justify-center', // Wider band
                                bed.status === 'Isolation' && 'bg-yellow-400',
                                bed.status === 'CPR' && 'bg-red-500'
                            )}>
                                <span className="text-white font-bold text-sm transform -rotate-90 whitespace-nowrap">
                                    {bed.status.toUpperCase()}
                                </span>
                            </div>
                        )}
                        <CardHeader className={cn(bed.status && 'pl-10')}>
                           <div className="flex justify-between items-start">
                                <CardTitle className="text-lg">{bed.name || `Bed ${bed.id}`}</CardTitle>
                           </div>
                        </CardHeader>
                        <CardContent className={cn(bed.status && 'pl-10')}>
                          {bed.patient ? (
                            <div>
                              <p><span className="font-semibold">Patient:</span> {bed.patient.name}</p>
                              <p><span className="font-semibold">Age:</span> {bed.patient.age}</p>
                            </div>
                          ) : (
                            <p className="text-muted-foreground">Empty</p>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>

      {selectedBed && accessLevel === 'edit' && (
        <PatientDetailsDialog
            icuId={icu.id}
            bed={selectedBed}
            open={!!selectedBed}
            onOpenChange={handleDialogChange}
        />
      )}
    </div>
  );
}

// Wrapping the main export in a React.Suspense to handle dynamic params
export default function ICUPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const [icuData, setIcuData] = useState<ICU | null>(null);

  // This function is passed to ICUPageContent and can be used to update state here if needed
  const handleDataLoad = (icu: ICU | null) => {
    setIcuData(icu);
  };
  
  const handleManagementDialogClose = async () => {
    // This is a bit of a hack to force a re-render of the page content
    // A more robust solution might involve a global state manager or more granular state updates
    // For now, we create a new component key to force remount
    const fetchedIcu = await getICUById(id);
    setIcuData(fetchedIcu);
  };
  
  return (
      <ICUPageContent id={id} onDataLoad={handleDataLoad} />
  );
}
