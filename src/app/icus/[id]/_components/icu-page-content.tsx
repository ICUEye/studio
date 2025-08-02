
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ICU, Hall, Bed, Patient } from '@/lib/types';
import { getICUById, manageHallsAndBeds } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PatientDetailsDialog } from './patient-details-dialog';
import { cn } from '@/lib/utils';
import { Biohazard, Heart, Wrench, Syringe, Droplet, Clock, ArrowRightLeft, AirVent, UtensilsCrossed, Bookmark, Search, Expand, Shrink } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { MultiSelect } from '@/components/ui/multi-select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const NoAnticoagulantIcon = () => (
    <div className="relative">
        <Droplet className="h-5 w-5" />
        <div className="absolute inset-0 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-destructive-foreground">
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        </div>
    </div>
)

const NoVasopressorsIcon = () => (
    <div className="relative">
        <Syringe className="h-5 w-5" />
        <div className="absolute inset-0 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-destructive-foreground">
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        </div>
    </div>
);


const PatientStatusIcons = ({ patient, isMinimized }: { patient: Patient, isMinimized: boolean }) => {
    const [needsUpdate, setNeedsUpdate] = useState(false);
    const [onVentilatorLong, setOnVentilatorLong] = useState(false);

    useEffect(() => {
        if (patient.lastUpdated) {
            const lastUpdatedDate = new Date(patient.lastUpdated);
            const now = new Date();
            const diffHours = (now.getTime() - lastUpdatedDate.getTime()) / (1000 * 60 * 60);
            setNeedsUpdate(diffHours > 24);
        } else {
            setNeedsUpdate(true); // if never updated, it needs an update.
        }

        const isOnlyVentilator = Array.isArray(patient.oxygenationType) && patient.oxygenationType.length === 1 && patient.oxygenationType[0] === 'Ventilator';

        if (isOnlyVentilator && patient.admissionDate) {
            const admissionDate = new Date(patient.admissionDate);
            const now = new Date();
            const diffDays = (now.getTime() - admissionDate.getTime()) / (1000 * 60 * 60 * 24);
            setOnVentilatorLong(diffDays >= 10);
        } else {
            setOnVentilatorLong(false);
        }
    }, [patient.lastUpdated, patient.oxygenationType, patient.admissionDate]);
    
    const icons = [
        { condition: !patient.vasopressors, icon: NoVasopressorsIcon, tooltip: 'Not on Vasopressors', color: 'text-orange-500' },
        { condition: !patient.anticoagulant, icon: NoAnticoagulantIcon, tooltip: 'Not on Anticoagulant', color: 'text-blue-500' },
        { condition: !patient.feeding, icon: UtensilsCrossed, tooltip: 'Not on Feeding', color: 'text-indigo-500' },
        { condition: patient.isolationRequired, icon: Biohazard, tooltip: 'Isolation Required', color: 'text-yellow-500' },
        { condition: needsUpdate, icon: Clock, tooltip: 'Details not updated in 24 hours', color: 'text-red-500' },
        { condition: onVentilatorLong, icon: AirVent, tooltip: 'On ventilator for long time', color: 'text-purple-500' },
        { condition: patient.canBeTransferred, icon: ArrowRightLeft, tooltip: 'Can be Transfer', color: 'text-green-500' },
    ].filter(item => item.condition);

    if (icons.length === 0) return null;

    return (
        <TooltipProvider>
            <div className={cn("flex flex-wrap gap-1 mt-1", isMinimized ? "gap-1.5 justify-center" : "gap-2")}>
                {icons.map(({ icon: Icon, tooltip, color }, index) => (
                    <Tooltip key={index}>
                        <TooltipTrigger asChild>
                             <div className={cn("h-6 w-6 flex items-center justify-center rounded-full bg-muted", color)}>
                                <Icon />
                             </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>{tooltip}</p>
                        </TooltipContent>
                    </Tooltip>
                ))}
            </div>
        </TooltipProvider>
    );
};


export function ICUPageContent({ initialIcu, initialAccessLevel }: { initialIcu: ICU, initialAccessLevel: 'view' | 'edit' }) {
  const [icu, setIcu] = useState<ICU>(initialIcu);
  const [accessLevel] = useState<'view' | 'edit'>(initialAccessLevel);
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);
  const { toast } = useToast();
  const [hallFilter, setHallFilter] = useState<string[]>(initialIcu.halls?.map(h => h.id) || []);
  const [searchTerm, setSearchTerm] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);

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

  useEffect(() => {
    if (accessLevel === 'edit' && (!icu.halls || icu.halls.length === 0)) {
        const addInitialHall = async () => {
            const result = await manageHallsAndBeds(icu.id, 'add-hall', { name: 'Hall A' });
            if (result.success) {
                await fetchICU();
            } else {
                toast({ title: 'Error', description: 'Failed to create initial hall.', variant: 'destructive' });
            }
        };
        addInitialHall();
    }
  }, [icu.id, icu.halls, accessLevel, fetchICU, toast]);
  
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
      await fetchICU();
    }
  }

  const handleBedStatusChange = async (hallId: string, bedId: string, status: Partial<Bed>) => {
    const result = await manageHallsAndBeds(icu.id, 'update-bed-extra-status', { hallId, bedId, ...status });
    if (result.success) {
      await fetchICU();
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  };

  const handleDialogClose = () => {
    fetchICU();
  };
  
  const hallOptions = icu.halls?.map(hall => ({ label: hall.name, value: hall.id })) || [];
  
  const filteredHalls = icu.halls?.filter(hall => hallFilter.includes(hall.id)) || [];

  const searchedAndFilteredHalls = filteredHalls
    .map(hall => {
      if (!searchTerm.trim()) {
        return hall;
      }
      const filteredBeds = hall.beds.filter(bed => {
        if (!bed.patient) {
          return false;
        }
        const searchTermLower = searchTerm.toLowerCase();
        const patientName = bed.patient.name?.toLowerCase() || '';
        const patientId = bed.patient.id?.toLowerCase() || '';
        return patientName.includes(searchTermLower) || patientId.includes(searchTermLower);
      });

      if (filteredBeds.length > 0) {
        return { ...hall, beds: filteredBeds };
      }
      return null;
    })
    .filter((hall): hall is Hall => hall !== null);

  const defaultActiveHalls = searchedAndFilteredHalls.map(h => h.id) || [];

  const bedsToShow = (hall: Hall) => {
    if (isMinimized) {
        return hall.beds.filter(bed => bed.patient || accessLevel === 'edit');
    }
    return hall.beds;
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex justify-end items-center mb-4 gap-4">
        <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
                placeholder="Search by patient name or ID..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-10"
            />
        </div>
        {icu.halls && icu.halls.length > 0 && (
          <div className="flex items-center gap-2">
            <Label htmlFor="hall-filter">Filter by Hall:</Label>
            <MultiSelect
                id="hall-filter"
                options={hallOptions}
                selected={hallFilter}
                onChange={setHallFilter}
                className="w-[250px]"
            />
          </div>
        )}
         <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={() => setIsMinimized(!isMinimized)}>
                        {isMinimized ? <Expand className="h-4 w-4" /> : <Shrink className="h-4 w-4" />}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{isMinimized ? 'Detailed View' : 'Compact View'}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
      </div>
      <div className="space-y-8">
        {!icu.halls || icu.halls.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No Halls</CardTitle>
            </CardHeader>
            <CardContent>
              {accessLevel === 'edit' ? (
                <p className="text-muted-foreground">Creating an initial hall for this ICU...</p>
              ) : (
                <p className="text-muted-foreground">There are no halls configured for this ICU.</p>
              )}
            </CardContent>
          </Card>
        ) : (
          <Accordion type="multiple" defaultValue={defaultActiveHalls} className="w-full" key={hallFilter.join(',') + searchTerm}>
            {searchedAndFilteredHalls.map((hall: Hall) => (
              <AccordionItem value={hall.id} key={hall.id}>
                 <div className="flex items-center w-full">
                    <AccordionTrigger className="text-2xl font-semibold hover:no-underline flex-1">
                      {hall.name}
                    </AccordionTrigger>
                </div>
                <AccordionContent className="pt-4">
                  <div className={cn("grid gap-4", isMinimized ? "grid-cols-[repeat(auto-fill,minmax(180px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(220px,1fr))]")}>
                    {bedsToShow(hall).map((bed: Bed) => (
                      <Card 
                        key={bed.id} 
                        className={cn(
                            'transition-shadow relative overflow-hidden flex flex-col',
                             accessLevel === 'edit' ? 'cursor-pointer hover:shadow-lg' : 'cursor-default',
                            !bed.patient && !bed.isBooked && 'bg-muted/50',
                            bed.isBooked && 'bg-blue-200',
                            bed.isUnavailable && 'bg-gray-200 opacity-70'
                        )}
                        onClick={() => handleBedClick(bed)}
                      >
                         {!isMinimized && bed.status && (
                             <div className={cn(
                                'absolute left-0 top-0 bottom-0 w-8 flex flex-col items-center justify-between py-4',
                                bed.status === 'Isolation' && 'bg-yellow-400',
                                bed.status === 'CPR' && 'bg-red-500'
                            )}>
                                <div className="flex-shrink-0">
                                    {bed.status === 'Isolation' && <Biohazard className="h-5 w-5 text-white" />}
                                    {bed.status === 'CPR' && <Heart className="h-5 w-5 text-white fill-white" />}
                                </div>
                                <div className={"flex-grow flex items-center justify-center"}>
                                    <span className="text-white font-bold uppercase tracking-wider -rotate-90 whitespace-nowrap text-xl">
                                        {bed.status}
                                    </span>
                                </div>
                            </div>
                        )}
                        <CardHeader className={cn('flex flex-col p-3', !isMinimized && bed.status && 'pl-10', isMinimized && 'p-2 space-y-1.5')}>
                            <div className="flex justify-between items-start gap-x-2">
                                <div className="flex items-center gap-2">
                                    {isMinimized && bed.status && (
                                        <div className={cn(bed.status === 'Isolation' && 'text-yellow-500', bed.status === 'CPR' && 'text-red-500')}>
                                            {bed.status === 'Isolation' && <Biohazard className="h-4 w-4" />}
                                            {bed.status === 'CPR' && <Heart className="h-4 w-4 fill-current" />}
                                        </div>
                                    )}
                                    <CardTitle className={cn('font-semibold', isMinimized ? 'text-base' : 'text-lg')}>{bed.name || `Bed ${bed.id}`}</CardTitle>
                                </div>
                                {bed.patient && (
                                     <div className={cn("flex items-center gap-2 text-xs shrink-0", isMinimized && "gap-1")}>
                                        <div className="p-1 bg-card/70 rounded-full px-2 py-0.5 border border-foreground/30 whitespace-nowrap">
                                            <span className="font-bold">{bed.patient.apacheScore === '' ? 0 : bed.patient.apacheScore}</span>
                                        </div>
                                        <div className="p-1 bg-card/70 rounded-full px-2 py-0.5 border border-foreground/30 whitespace-nowrap">
                                            <span className="font-bold">{bed.patient.sofaScore === '' ? 0 : bed.patient.sofaScore}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                           <div className={cn("flex justify-between items-start gap-x-2", isMinimized && 'mt-0')}>
                                <div className={cn('font-semibold flex items-center gap-x-2 truncate', isMinimized ? 'text-sm' : 'text-base')}>
                                  {bed.patient && <span className="truncate">{bed.patient.name}</span>}
                                </div>
                                {bed.patient && bed.patient.id && !isMinimized && <span className="text-sm text-muted-foreground shrink-0">{bed.patient.id}</span>}
                           </div>
                           {bed.patient && !isMinimized && <PatientStatusIcons patient={bed.patient} isMinimized={isMinimized} />}
                           {bed.patient && isMinimized && <PatientStatusIcons patient={bed.patient} isMinimized={isMinimized} />}
                        </CardHeader>
                        <CardContent className={cn('flex-grow flex flex-col justify-between p-3 pt-0 gap-1', !isMinimized && bed.status && 'pl-10', isMinimized ? "p-2" : "")}>
                          {bed.patient ? (
                           <>
                                <div className="text-xs space-y-1 mt-1">
                                   {!isMinimized && bed.patient.oxygenationType && (
                                       <div>
                                           <span className="font-semibold">Oxygen:</span> {Array.isArray(bed.patient.oxygenationType) ? bed.patient.oxygenationType.join(', ') : bed.patient.oxygenationType}
                                       </div>
                                   )}
                                   {!isMinimized && bed.patient.diagnosis && (
                                       <div className="truncate">
                                           <span className="font-semibold">Diagnosis:</span> {bed.patient.diagnosis}
                                       </div>
                                   )}
                                </div>
                               {bed.patient.criticalValues && (
                                   <div className={cn("text-center pt-1 flex-grow flex items-end justify-center", isMinimized && "pb-1")}>
                                       <div className="inline-block border border-red-600 text-red-600 rounded-full px-3 py-1 text-sm font-semibold truncate max-w-full">
                                           {bed.patient.criticalValues}
                                       </div>
                                   </div>
                               )}
                           </>
                          ) : (
                             <div className="flex flex-col items-center justify-between h-full">
                                {isMinimized && accessLevel === 'edit' ? (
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
                                    <>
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
                                            <p className="text-muted-foreground text-center flex-grow flex items-center justify-center">
                                                {bed.isBooked ? 'Booked' : bed.isUnavailable ? 'Unavailable' : 'Empty'}
                                            </p>
                                        )}
                                    </>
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
