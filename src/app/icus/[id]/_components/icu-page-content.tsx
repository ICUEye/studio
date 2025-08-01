
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ICU, Hall, Bed, Patient } from '@/lib/types';
import { getICUById, manageHallsAndBeds } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PatientDetailsDialog } from './patient-details-dialog';
import { cn } from '@/lib/utils';
import { Biohazard, Heart, Bookmark, Wrench } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';


export function ICUPageContent({ initialIcu, initialAccessLevel }: { initialIcu: ICU, initialAccessLevel: 'view' | 'edit' }) {
  const [icu, setIcu] = useState<ICU>(initialIcu);
  const [accessLevel] = useState<'view' | 'edit'>(initialAccessLevel);
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);
  const { toast } = useToast();

  const fetchICU = useCallback(async () => {
    if (!icu.id) return;
    try {
      const fetchedIcu = await getICUById(icu.id);
      if(fetchedIcu) {
        setIcu(fetchedIcu);
      }
    } catch (e) {
      console.error("Failed to refetch ICU data", e);
      toast({ title: 'Error', description: 'Failed to refetch ICU data.', variant: 'destructive' });
    }
  }, [icu.id, toast]);
  
  const handleBedClick = (bed: Bed) => {
    if (accessLevel === 'edit') {
       if (bed.isBooked || bed.isUnavailable) {
        // Don't open dialog for booked or unavailable beds
        return;
      }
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
      await fetchICU();
    }
  }

  const handleBedStatusChange = async (hallId: string, bedId: string, status: Partial<Bed>) => {
    const result = await manageHallsAndBeds(icu.id, 'update-bed-extra-status', { hallId, bedId, ...status });
    if (result.success) {
      toast({ title: 'Success', description: result.success });
      await fetchICU();
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  };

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
                            'transition-shadow relative overflow-hidden flex flex-col',
                             accessLevel === 'edit' && !bed.isBooked && !bed.isUnavailable ? 'cursor-pointer hover:shadow-lg' : 'cursor-default',
                            !bed.patient && !bed.isBooked && 'bg-muted/50',
                            bed.isBooked && 'bg-blue-200',
                            bed.isUnavailable && 'bg-gray-200 opacity-70'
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
                        <CardContent className={cn('flex-grow flex flex-col justify-between', bed.status && 'pl-10')}>
                          {bed.patient ? (
                            <div>
                              <p><span className="font-semibold">Patient:</span> {bed.patient.name}</p>
                              <p><span className="font-semibold">Age:</span> {bed.patient.age}</p>
                            </div>
                          ) : (
                             <div className="flex flex-col items-center justify-between h-full">
                                { !bed.isBooked && !bed.isUnavailable && <p className="text-muted-foreground font-semibold mb-2">Empty Bed</p> }
                                {accessLevel === 'edit' ? (
                                  <div className="space-y-2 py-4 flex-grow flex flex-col justify-center items-center" onClick={(e) => e.stopPropagation()}>
                                    {bed.isBooked && (
                                        <div onClick={() => handleBedStatusChange(hall.id, bed.id, { isBooked: false })} className="flex flex-col items-center gap-2 text-blue-800 cursor-pointer">
                                            <Bookmark className="h-8 w-8" />
                                            <p className="font-semibold">Booked</p>
                                        </div>
                                    )}
                                    {bed.isUnavailable && (
                                        <div onClick={() => handleBedStatusChange(hall.id, bed.id, { isUnavailable: false })} className="flex flex-col items-center gap-2 text-gray-800 cursor-pointer">
                                            <Wrench className="h-8 w-8" />
                                            <p className="font-semibold">Unavailable</p>
                                        </div>
                                    )}
                                    {!bed.isBooked && !bed.isUnavailable && (
                                        <>
                                            <div className="flex items-center space-x-2">
                                                <Checkbox 
                                                    id={`booked-${bed.id}`} 
                                                    checked={bed.isBooked}
                                                    disabled={bed.isUnavailable}
                                                    onCheckedChange={(checked) => handleBedStatusChange(hall.id, bed.id, { isBooked: !!checked })}
                                                />
                                                <Label htmlFor={`booked-${bed.id}`} className={cn(bed.isUnavailable && 'text-muted-foreground')}>Booked</Label>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <Checkbox 
                                                    id={`unavailable-${bed.id}`}
                                                    checked={bed.isUnavailable}
                                                    disabled={bed.isBooked}
                                                    onCheckedChange={(checked) => handleBedStatusChange(hall.id, bed.id, { isUnavailable: !!checked })}
                                                />
                                                <Label htmlFor={`unavailable-${bed.id}`} className={cn(bed.isBooked && 'text-muted-foreground')}>Unavailable</Label>
                                            </div>
                                        </>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-muted-foreground text-center">Empty</p>
                                )}
                                <div/> 
                            </div>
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
