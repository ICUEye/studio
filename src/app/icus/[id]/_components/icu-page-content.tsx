
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ICU, Hall, Bed, Patient } from '@/lib/types';
import { getICUById } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PatientDetailsDialog } from './patient-details-dialog';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Biohazard, Heart } from 'lucide-react';

export function ICUPageContent({ initialIcu, initialAccessLevel }: { initialIcu: ICU, initialAccessLevel: 'view' | 'edit' }) {
  const [icu, setIcu] = useState<ICU>(initialIcu);
  const [accessLevel] = useState<'view' | 'edit'>(initialAccessLevel);
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);

  const fetchICU = useCallback(async () => {
    if (!icu.id) return;
    try {
      const fetchedIcu = await getICUById(icu.id);
      if(fetchedIcu) {
        setIcu(fetchedIcu);
      }
    } catch (e) {
      // Handle error, maybe show a toast
      console.error("Failed to refetch ICU data", e);
    }
  }, [icu.id]);
  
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

  const defaultActiveHalls = icu.halls?.map(hall => hall.id) || [];

  return (
    <div className="container mx-auto py-8 px-4">
      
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
                <AccordionContent className="pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
                                'absolute left-0 top-0 bottom-0 w-8 flex flex-col items-center justify-between py-4',
                                bed.status === 'Isolation' && 'bg-yellow-400',
                                bed.status === 'CPR' && 'bg-red-500'
                            )}>
                                <div className="flex-shrink-0">
                                    {bed.status === 'Isolation' && <Biohazard className="h-5 w-5 text-white" />}
                                    {bed.status === 'CPR' && <Heart className="h-5 w-5 text-white fill-white" />}
                                </div>
                                <div className="flex-grow flex items-center justify-center">
                                    <span className="text-white font-bold uppercase tracking-wider -rotate-90 whitespace-nowrap text-xs">
                                        {bed.status}
                                    </span>
                                </div>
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
