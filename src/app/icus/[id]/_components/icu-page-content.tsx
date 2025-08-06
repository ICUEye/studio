
'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type { ICU, Hall, Bed, Patient } from '@/lib/types';
import { getICUById, manageHallsAndBeds, authenticateSupervisor, updatePatientDetails, admitPatient, dischargePatient } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PatientDetailsDialog } from '@/app/icus/[id]/_components/patient-details-dialog';
import { cn } from '@/lib/utils';
import { Biohazard, Heart, Wrench, Clock, ArrowRightLeft, AirVent, UtensilsCrossed, Bookmark, Users, Bed as BedIcon, AlertTriangle, Search, Expand, Shrink, FileText, X, LogOut, Info, BookText, FlaskConical, Calculator } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { NoAnticoagulantIcon } from '@/app/icus/[id]/_components/shared-icons';
import { HallsBedsManagementDialog } from '@/app/icus/[id]/_components/halls-beds-management-dialog';
import { Button } from '@/components/ui/button';
import { IconMeaningDialog } from '@/app/icus/[id]/_components/icon-meaning-dialog';
import { HelpDialog } from '@/app/icus/[id]/_components/help-dialog';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import Header from '@/components/header';
import type { SofaState, ApacheState } from '@/lib/state';
import { initialSofaState, initialApacheState } from '@/lib/state';
import { ScoreCalculatorDialog } from './score-calculator-dialog';
import { HistoryDialog } from './history-dialog';
import { LabsDialog } from './labs-dialog';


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

        const oxygenationType = Array.isArray(patient.oxygenationType) ? patient.oxygenationType : [];
        const onTracheostomy = oxygenationType.includes('Tracheostomy');
        const isOnlyVentilator = oxygenationType.length === 1 && oxygenationType[0] === 'Ventilator';

        if (!onTracheostomy && isOnlyVentilator && patient.intubationDate) {
            const intubationDate = new Date(patient.intubationDate);
            const now = new Date();
            const diffDays = (now.getTime() - intubationDate.getTime()) / (1000 * 60 * 60 * 24);
            setOnVentilatorLong(diffDays >= 10);
        } else {
            setOnVentilatorLong(false);
        }
    }, [patient.lastUpdated, patient.oxygenationType, patient.intubationDate]);
    
    const icons = [
        { condition: !!patient.vasopressors, icon: Wrench, tooltip: `On Vasopressors: ${patient.vasopressors}`, color: 'text-orange-500' },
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
            <div className={cn("flex flex-wrap gap-1", isMinimized ? "gap-1.5 justify-center" : "gap-2")}>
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

function SearchDialog({ searchTerm, onSearchTermChange }: { searchTerm: string, onSearchTermChange: (term: string) => void}) {
    const [isOpen, setIsOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                inputRef.current?.focus();
            }, 100);
        }
    }, [isOpen]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setIsOpen(false);
    };

    const clearSearch = () => {
        onSearchTermChange('');
        setIsOpen(false);
    }
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="icon" className="h-8 w-8 px-2">
                                <Search className="h-4 w-4" />
                            </Button>
                        </DialogTrigger>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Search Patient or Bed</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Search Patient or Bed</DialogTitle>
                    <DialogDescription>
                        Enter a patient name, ID, or bed name to search.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSearch}>
                    <div className="grid flex-1 gap-2">
                        <Label htmlFor="search-input" className="sr-only">
                            Search
                        </Label>
                        <div className="relative">
                             <Input
                                ref={inputRef}
                                id="search-input"
                                placeholder="Patient name, ID, or Bed name..."
                                value={searchTerm}
                                onChange={(e) => onSearchTermChange(e.target.value)}
                            />
                            {searchTerm && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                                    onClick={() => onSearchTermChange('')}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                    <DialogFooter className="mt-4">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">Cancel</Button>
                        </DialogClose>
                        {searchTerm && (
                            <Button type="button" variant="secondary" onClick={clearSearch}>Clear Search</Button>
                        )}
                        <Button type="submit">Search</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

const SupervisorAuthDialog = ({ icuId, onAuthenticated }: { icuId: string, onAuthenticated: () => void }) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    
    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!icuId) return;
        
        const result = await authenticateSupervisor(icuId, password);
        if(result.success) {
            setIsOpen(false);
            onAuthenticated();
        } else {
            setError(result.error || 'Incorrect password.');
        }
    };
    
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8">
                  <Wrench className="h-4 w-4" />
                </Button>
              </DialogTrigger>
            </TooltipTrigger>
            <TooltipContent>
              <p>Edit Halls &amp; Beds</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supervisor Authentication</DialogTitle>
            <DialogDescription>
              Enter the supervisor password to manage halls and beds.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAuth} className="space-y-4">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Supervisor Password"
              autoFocus
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit">Authenticate</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    );
};

export function ICUPageContent({ initialIcu, accessLevel }: { initialIcu: ICU, accessLevel: 'view' | 'edit' }) {
  const [icu, setIcu] = useState(initialIcu);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  
  const [isMinimized, setIsMinimized] = useState(false);
  const [showCriticalOnly, setShowCriticalOnly] = useState(false);
  const [showHighSofaOnly, setShowHighSofaOnly] = useState(false);
  const [showHighApacheOnly, setShowHighApacheOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isManagementOpen, setIsManagementOpen] = useState(false);
  const [hallFilter, setHallFilter] = useState<string[]>(initialIcu.halls?.map(h => h.id) || []);
  
  const [dialogState, setDialogState] = useState<{
    bed: Bed | null;
    patient: Patient | null;
  }>({ bed: null, patient: null });

  const [isPatientDetailsOpen, setIsPatientDetailsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isLabsOpen, setIsLabsOpen] = useState(false);
  const [calculatorType, setCalculatorType] = useState<'sofa' | 'apache' | null>(null);

  const [sofaState, setSofaState] = useState<SofaState>(initialSofaState);
  const [apacheState, setApacheState] = useState<ApacheState>(initialApacheState);

  const hallOptions = useMemo(() => icu?.halls?.map(h => ({ label: h.name, value: h.id })) || [], [icu?.halls]);
  
  const fetchICU = useCallback(async (selectBedId?: string) => {
    if (!initialIcu.id) return;
    setLoading(true);
    try {
        const { icu: fetchedIcu, error } = await getICUById(initialIcu.id);
        if (error) {
            toast({ title: 'Error', description: error, variant: 'destructive' });
        } else if (fetchedIcu) {
            setIcu(fetchedIcu);
            setHallFilter(prevFilter => {
                const currentHallIds = new Set(fetchedIcu.halls?.map(h => h.id) || []);
                const newFilter = prevFilter.filter(id => currentHallIds.has(id));
                if (newFilter.length === 0 && fetchedIcu.halls && fetchedIcu.halls.length > 0) {
                    return fetchedIcu.halls.map(h => h.id);
                }
                return newFilter;
            });

            if (selectBedId) {
                const bed = fetchedIcu.halls?.flatMap(h => h.beds).find(b => b.id === selectBedId);
                if (bed) {
                    setDialogState({ bed: bed, patient: bed.patient || null });
                    setIsPatientDetailsOpen(true);
                }
            }
        }
    } catch (e) {
        console.error("Failed to refetch ICU data", e);
        toast({ title: 'Error', description: 'Failed to refetch ICU data.', variant: 'destructive' });
    } finally {
        setLoading(false);
    }
  }, [initialIcu.id, toast]);

  useEffect(() => {
    setIcu(initialIcu);
    setHallFilter(initialIcu.halls?.map(h => h.id) || []);
  }, [initialIcu]);
  
  useEffect(() => {
    try {
      const savedSofa = localStorage.getItem('sofaState');
      if (savedSofa && savedSofa.trim() !== '') setSofaState(JSON.parse(savedSofa));
      const savedApache = localStorage.getItem('apacheState');
      if (savedApache && savedApache.trim() !== '') setApacheState(JSON.parse(savedApache));
    } catch (error) {
      console.error("Failed to parse calculator state from localStorage", error);
    }
  }, []);

  useEffect(() => {
    try {
        localStorage.setItem('sofaState', JSON.stringify(sofaState));
    } catch (error) {
        console.error("Failed to save SOFA state to localStorage", error);
    }
  }, [sofaState]);

  useEffect(() => {
    try {
        localStorage.setItem('apacheState', JSON.stringify(apacheState));
    } catch (error) {
        console.error("Failed to save APACHE state to localStorage", error);
    }
  }, [apacheState]);

  const handleBedClick = (bed: Bed) => {
    setDialogState({ bed, patient: bed.patient || null });
    setIsPatientDetailsOpen(true);
  };
  
  const handlePatientUpdate = useCallback((patientData?: Patient) => {
    if(patientData) {
      setDialogState(prev => ({ ...prev, patient: patientData }));
    }
    fetchICU(dialogState.bed?.id);
    setIsPatientDetailsOpen(false);
    setIsHistoryOpen(false);
    setIsLabsOpen(false);
  }, [dialogState.bed?.id, fetchICU]);

  const handleBedExtraStatusChange = useCallback(async (hallId: string, bedId: string, status: Partial<Bed>) => {
    if (!icu) return;
    const result = await manageHallsAndBeds(icu.id, 'update-bed-extra-status', { hallId, bedId, ...status });
    if (result.success && result.icu) {
       setIcu(result.icu);
    } else if (result.success) {
       fetchICU();
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  }, [icu, fetchICU, toast]);

  const handleHallFilterToggle = (hallId: string) => {
    let newSelectedHalls: string[];
    const isCurrentlySelected = hallFilter.includes(hallId);
    if (isCurrentlySelected) {
      newSelectedHalls = hallFilter.filter((id) => id !== hallId);
    } else {
      newSelectedHalls = [...hallFilter, hallId];
    }
    if (newSelectedHalls.length === 0) {
        setHallFilter(hallOptions.map(h => h.value));
    } else {
        setHallFilter(newSelectedHalls);
    }
  };

  const handleScoreCalculated = (scoreType: 'sofa' | 'apache', score: number) => {
      if (dialogState.patient) {
        const updatedPatient = { ...dialogState.patient, [scoreType === 'sofa' ? 'sofaScore' : 'apacheScore']: score };
        setDialogState(prev => ({ ...prev, patient: updatedPatient }));
      }
      setCalculatorType(null); // Close calculator
      setIsPatientDetailsOpen(true); // Ensure patient dialog stays open
  };

  const openCalculator = (patient: Patient, type: 'sofa' | 'apache') => {
      setDialogState(prev => ({ ...prev, patient }));
      setCalculatorType(type);
      setIsPatientDetailsOpen(false);
  }
  
  const renderHeaderFilters = () => {
    if (!icu) return null;
    return (
        <div className="flex flex-wrap items-center gap-2 justify-end w-full">
            <SearchDialog searchTerm={searchTerm} onSearchTermChange={setSearchTerm} />
            {icu.halls && icu.halls.length > 1 && (
                <div className="flex items-center gap-1 rounded-md border bg-muted p-0.5">
                    {hallOptions.map(hall => (
                        <Button
                        key={hall.value}
                        variant={hallFilter.includes(hall.value) ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => handleHallFilterToggle(hall.value)}
                        className={cn("h-8 px-3", hallFilter.includes(hall.value) && "bg-primary text-primary-foreground hover:bg-primary/90")}
                        >
                        {hall.label}
                        </Button>
                    ))}
                </div>
            )}
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="outline" size="icon" onClick={() => setShowCriticalOnly(!showCriticalOnly)} data-active={showCriticalOnly} className="h-8 w-8 px-2 data-[active=true]:border-destructive data-[active=true]:text-destructive">
                            <AlertTriangle className="h-4 w-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{showCriticalOnly ? 'Show All Patients' : 'Show Critical Only'}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="outline" size="sm" onClick={() => setShowHighSofaOnly(!showHighSofaOnly)} data-active={showHighSofaOnly} className="h-8 data-[active=true]:border-destructive data-[active=true]:text-destructive">
                            SOFA &gt; 9
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{showHighSofaOnly ? 'Show All SOFA Scores' : 'Show SOFA > 9 Only'}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
             <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="outline" size="sm" onClick={() => setShowHighApacheOnly(!showHighApacheOnly)} data-active={showHighApacheOnly} className="h-8 data-[active=true]:border-destructive data-[active=true]:text-destructive">
                            APACHE &gt; 24
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{showHighApacheOnly ? 'Show All APACHE Scores' : 'Show APACHE > 24 Only'}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
    );
};
  
  if (loading && !icu.id) {
      return (
        <div className="flex flex-col h-full">
            <Header icuName={initialIcu.name}>
                 <div className="flex items-center gap-2 animate-pulse">
                    <Skeleton className="h-8 w-8" />
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-8 w-32" />
                 </div>
            </Header>
            <div className="p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                </div>
                <Skeleton className="h-64 w-full" />
            </div>
        </div>
      )
  }
  
  if (!icu.id) return <div>ICU data not found.</div>;

  const filteredHalls = icu.halls?.filter(hall => hallFilter.includes(hall.id)) || [];

  const allBeds = icu.halls?.flatMap(h => h.beds) || [];
  const totalBeds = allBeds.length;
  const occupiedBeds = allBeds.filter(b => !!b.patient).length;
  const emptyBeds = allBeds.filter(b => !b.patient && !b.isBooked && !b.isUnavailable).length;
  const unavailableBeds = allBeds.filter(b => b.isUnavailable).length;
  const bookedBeds = allBeds.filter(b => b.isBooked).length;
  const onVentilator = allBeds.filter(b => b.patient && Array.isArray(b.patient.oxygenationType) && b.patient.oxygenationType.includes('Ventilator')).length;
  const isolationBeds = allBeds.filter(bed => bed.status === 'Isolation').length;
  const isolationPatients = allBeds.filter(bed => bed.patient?.isolationRequired).length;
  const highSofaScore = allBeds.filter(b => b.patient && Number(b.patient.sofaScore) > 9).length;
  const highApacheScore = allBeds.filter(b => b.patient && Number(b.patient.apacheScore) > 24).length;

  const searchedAndFilteredHalls = filteredHalls
    .map(hall => {
      const bedsWithPatients = hall.beds.filter(bed => {
        if (searchTerm.trim()) {
          const searchTermLower = searchTerm.toLowerCase();
          const bedName = bed.name?.toLowerCase() || '';
          if (bedName.includes(searchTermLower)) return true;
          if (!bed.patient) return false;
          const patientName = bed.patient.name?.toLowerCase() || '';
          const patientId = bed.patient.id?.toLowerCase() || '';
          if (!(patientName.includes(searchTermLower) || patientId.includes(searchTermLower))) {
            return false;
          }
        }
        if (showCriticalOnly) {
           if (!bed.patient || !bed.patient.criticalValues) return false;
        }
        if (showHighSofaOnly) {
          if (!bed.patient) return false;
          const sofa = typeof bed.patient.sofaScore === 'number' ? bed.patient.sofaScore : -1;
          if (sofa <= 9) return false;
        }
        if (showHighApacheOnly) {
          if (!bed.patient) return false;
          const apache = typeof bed.patient.apacheScore === 'number' ? bed.patient.apacheScore : -1;
          if (apache <= 24) return false;
        }
        return true;
      });
      if (bedsWithPatients.length > 0 || searchTerm.trim() === '') {
        return { ...hall, beds: bedsWithPatients };
      }
      return null;
    })
    .filter((hall): hall is Hall => hall !== null);

  const defaultActiveHalls = searchedAndFilteredHalls.map(h => h.id) || [];
  
  const getSofaScoreColor = (score: number | string | undefined | null): string => {
    const numericScore = Number(score);
    if (isNaN(numericScore)) return 'bg-card/70';
    if (numericScore >= 10) return 'bg-red-500 text-white';
    if (numericScore >= 7) return 'bg-yellow-400 text-black';
    if (numericScore >= 0) return 'bg-green-500 text-white';
    return 'bg-card/70';
  }

  const getApacheScoreColor = (score: number | string | undefined | null): string => {
    const numericScore = Number(score);
    if (isNaN(numericScore)) return 'bg-card/70';
    if (numericScore > 24) return 'bg-red-500 text-white';
    if (numericScore >= 15) return 'bg-yellow-400 text-black';
    if (numericScore >= 0) return 'bg-green-500 text-white';
    return 'bg-card/70';
  }

  const getCardBackgroundColor = (patient?: Patient): string => {
    if (!patient) return '';
    const sofaScore = Number(patient.sofaScore);
    const apacheScore = Number(patient.apacheScore);
    const isSofaRed = !isNaN(sofaScore) && sofaScore >= 10;
    const isApacheRed = !isNaN(apacheScore) && apacheScore > 24;
    if (isSofaRed || isApacheRed) return 'bg-red-200';
    const isSofaYellow = !isNaN(sofaScore) && sofaScore >= 7;
    const isApacheYellow = !isNaN(apacheScore) && apacheScore >= 15;
    if (isSofaYellow || isApacheYellow) return 'bg-yellow-200';
    const isSofaGreen = !isNaN(sofaScore) && sofaScore >= 0;
    const isApacheGreen = !isNaN(apacheScore) && apacheScore >= 0;
    if (isSofaGreen || isApacheGreen) return 'bg-green-200';
    return '';
  };

  const headerActions = (
    <>
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={() => setIsMinimized(!isMinimized)} className="h-8 w-8 px-2">
                        {isMinimized ? <Expand className="h-4 w-4" /> : <Shrink className="h-4 w-4" />}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{isMinimized ? 'Detailed View' : 'Compact View'}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button asChild variant="outline" size="icon" className="h-8 w-8 px-2">
                        <Link href={`/print/${icu.id}`} target="_blank">
                            <FileText className="h-4 w-4" />
                        </Link>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Summary</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
       <div className="h-8 w-8">
            <IconMeaningDialog />
       </div>
       <div className="h-8 w-8">
          <HelpDialog />
       </div>
       {accessLevel === 'edit' && <SupervisorAuthDialog icuId={icu.id} onAuthenticated={() => setIsManagementOpen(true)} /> }
      <TooltipProvider>
          <Tooltip>
              <TooltipTrigger asChild>
                  <Button asChild variant="destructive" size="icon" className="h-8 w-8 px-2">
                      <Link href="/icus">
                          <LogOut className="h-4 w-4" />
                      </Link>
                  </Button>
              </TooltipTrigger>
              <TooltipContent>
                  <p>Logout</p>
              </TooltipContent>
          </Tooltip>
      </TooltipProvider>
    </>
  );

  return (
    <div className="flex flex-col h-full">
        <Header icuName={icu.name} actions={headerActions}>
            <div className="flex items-center justify-end w-full">
              {renderHeaderFilters()}
            </div>
        </Header>
        
        <div className="flex-grow p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-1">
                <div className="flex flex-wrap gap-2">
                    <Card className="flex-grow min-w-[140px]">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3">
                            <CardTitle className="text-xs font-medium">Occupied / Total</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="flex justify-center items-center p-2">
                            <div className="text-lg font-bold">{occupiedBeds} / {totalBeds}</div>
                        </CardContent>
                    </Card>
                    <Card className="flex-grow min-w-[140px]">
                        <CardContent className="p-2 h-full flex items-center">
                            <div className="grid grid-cols-3 items-center text-xs w-full text-center gap-1 h-full">
                                <div className="flex flex-col items-center justify-center">
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <div className="cursor-default"><BedIcon className="h-4 w-4 text-green-500"/></div>
                                            </TooltipTrigger>
                                            <TooltipContent>Empty</TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                    <span className="font-bold">{emptyBeds}</span>
                                </div>
                                <div className="flex flex-col items-center justify-center">
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <div
                                                    className={cn("cursor-default", accessLevel === 'edit' && "cursor-pointer")}
                                                    onClick={(e) => {
                                                      if(accessLevel === 'edit') {
                                                          e.stopPropagation();
                                                          const bedToUpdate = allBeds.find(b => b.isUnavailable);
                                                          if(bedToUpdate) {
                                                              const hall = icu.halls?.find(h => h.beds.some(b => b.id === bedToUpdate.id));
                                                              if(hall) handleBedExtraStatusChange(hall.id, bedToUpdate.id, { isUnavailable: false });
                                                          }
                                                      }
                                                    }}
                                                >
                                                    <Wrench className="h-4 w-4 text-red-500"/>
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent>Unavailable</TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                    <span className="font-bold">{unavailableBeds}</span>
                                </div>
                                <div className="flex flex-col items-center justify-center">
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                 <div
                                                    className={cn("cursor-default", accessLevel === 'edit' && "cursor-pointer")}
                                                    onClick={(e) => {
                                                      if(accessLevel === 'edit') {
                                                          e.stopPropagation();
                                                          const bedToUpdate = allBeds.find(b => b.isBooked);
                                                          if(bedToUpdate) {
                                                              const hall = icu.halls?.find(h => h.beds.some(b => b.id === bedToUpdate.id));
                                                              if(hall) handleBedExtraStatusChange(hall.id, bedToUpdate.id, { isBooked: false });
                                                          }
                                                      }
                                                  }}
                                                >
                                                    <Bookmark className="h-4 w-4 text-blue-500"/>
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent>Booked</TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                    <span className="font-bold">{bookedBeds}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="flex-grow min-w-[140px]">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3">
                            <CardTitle className="text-xs font-medium">High Risk Patients</CardTitle>
                            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="p-2">
                            <div className="flex justify-between items-center text-xs">
                                <span className="font-bold">SOFA &gt; 9:</span>
                                <span className="font-bold text-red-600">{highSofaScore}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                                <span className="font-bold">APACHE &gt; 24:</span>
                                <span className="font-bold text-red-600">{highApacheScore}</span>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="flex-grow min-w-[140px]">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3">
                            <CardTitle className="text-xs font-medium">On Ventilator</CardTitle>
                            <AirVent className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="p-2">
                            <div className="text-lg font-bold text-center">{onVentilator}</div>
                        </CardContent>
                    </Card>
                    <Card className={cn("flex-grow min-w-[140px]", isolationPatients > isolationBeds && "animate-pulse-red")}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3">
                            <CardTitle className="text-xs font-medium">Isolation</CardTitle>
                            <Biohazard className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="p-2">
                            <div className="flex justify-between items-center text-xs">
                                <span className="font-bold">Patients:</span>
                                <span className="font-bold text-yellow-600">{isolationPatients}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                                <span className="font-bold">Beds:</span>
                                <span className="font-bold text-yellow-600">{isolationBeds}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <ScrollArea className="flex-grow">
                {!icu.halls || icu.halls.length === 0 ? (
                <Card>
                    <CardHeader>
                    <CardTitle>No Halls</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">There are no halls for this ICU. Go to management to add one.</p>
                    </CardContent>
                </Card>
                ) : (
                <Accordion type="multiple" defaultValue={defaultActiveHalls} className="w-full" key={hallFilter.join(',') + searchTerm + showCriticalOnly + showHighSofaOnly + showHighApacheOnly}>
                    {searchedAndFilteredHalls.map((hall: Hall) => (
                    <AccordionItem value={hall.id} key={hall.id}>
                        <div className="flex items-center w-full">
                            <AccordionTrigger className="text-2xl font-semibold hover:no-underline flex-1">
                            {hall.name}
                            </AccordionTrigger>
                        </div>
                        <AccordionContent className="pt-4">
                        <div className={cn("grid gap-2", isMinimized ? "grid-cols-[repeat(auto-fill,minmax(120px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(250px,1fr))]")}>
                            {hall.beds.map((bed: Bed) => {
                             const criticalValuesArray = bed.patient?.criticalValues?.split(',').map(v => v.trim()).filter(Boolean) || [];
                             const hasMultipleCriticals = criticalValuesArray.length > 1;
                             const isBedClickable = !!bed.patient || (accessLevel === 'edit' && !bed.isBooked && !bed.isUnavailable);
                            return (
                            <Card 
                                key={bed.id} 
                                className={cn(
                                    'transition-shadow relative overflow-hidden flex flex-col',
                                    isBedClickable && 'cursor-pointer hover:shadow-lg',
                                    !bed.patient && !bed.isBooked && !bed.isUnavailable && accessLevel === 'edit' ? 'bg-muted/50 hover:bg-muted/80' : !bed.patient && 'bg-muted/50',
                                    bed.isBooked && 'bg-blue-100',
                                    bed.isUnavailable && 'bg-gray-200 opacity-70',
                                    getCardBackgroundColor(bed.patient)
                                )}
                                onClick={() => {
                                  if (isBedClickable) {
                                    handleBedClick(bed);
                                  }
                                }}
                            >
                                {!isMinimized && bed.status && (
                                    <div className={cn(
                                        'absolute left-0 top-0 bottom-0 w-6 flex flex-col items-center justify-start py-2',
                                        bed.status === 'Isolation' && 'bg-yellow-400',
                                        bed.status === 'CPR' && 'bg-red-500'
                                    )}>
                                        <div className="flex-shrink-0 pt-1">
                                            {bed.status === 'Isolation' && <Biohazard className="h-4 w-4 text-white" />}
                                            {bed.status === 'CPR' && <Heart className="h-4 w-4 text-white fill-white" />}
                                        </div>
                                        <div className="flex-grow flex items-center justify-center">
                                            <span className="text-white font-bold uppercase tracking-wider -rotate-90 whitespace-nowrap text-lg">
                                                {bed.status}
                                            </span>
                                        </div>
                                    </div>
                                )}
                                <CardHeader className={cn('flex flex-col p-2', !isMinimized && bed.status && 'pl-8', isMinimized && 'p-2 space-y-0.5')}>
                                    <div className="flex justify-between items-start gap-x-2">
                                        <div className="flex-grow">
                                            <div className="flex items-center gap-2">
                                                    <div className="flex items-center gap-2 flex-grow">
                                                        {isMinimized && bed.status && (
                                                            <div className={cn(bed.status === 'Isolation' && 'text-yellow-500', bed.status === 'CPR' && 'text-red-500')}>
                                                                {bed.status === 'Isolation' && <Biohazard className="h-4 w-4" />}
                                                                {bed.status === 'CPR' && <Heart className="h-4 w-4 fill-current" />}
                                                            </div>
                                                        )}
                                                        <CardTitle className={cn('font-semibold', isMinimized ? 'text-base' : 'text-lg')}>{bed.name || `Bed ${bed.id}`}</CardTitle>
                                                    </div>
                                                     {bed.patient && (
                                                        <div className="flex items-center gap-1">
                                                            <div className={cn("p-1 rounded-full px-1.5 py-0.5 border border-foreground/30 whitespace-nowrap text-xs", getSofaScoreColor(bed.patient.sofaScore))}>
                                                                <span className="font-bold">
                                                                    {isMinimized ? '' : 'SOFA: '}{bed.patient.sofaScore === '' || bed.patient.sofaScore === null || bed.patient.sofaScore === undefined ? 'N/A' : bed.patient.sofaScore}
                                                                </span>
                                                            </div>
                                                            <div className={cn("p-1 rounded-full px-1.5 py-0.5 border border-foreground/30 whitespace-nowrap text-xs", getApacheScoreColor(bed.patient.apacheScore))}>
                                                                <span className="font-bold">
                                                                   {isMinimized ? '' : 'APACHE: '}{bed.patient.apacheScore === '' || bed.patient.apacheScore === null || bed.patient.apacheScore === undefined ? 'N/A' : bed.patient.apacheScore}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    )}
                                            </div>
                                            {bed.patient && !isMinimized && (
                                                <>
                                                    <div className='text-base truncate font-semibold'>{bed.patient.name}</div>
                                                </>
                                            )}
                                            {bed.patient && !isMinimized && bed.patient.id && <div className="text-sm text-muted-foreground shrink-0">{bed.patient.id}</div>}
                                        </div>
                                    </div>
                                    <div className={cn("flex justify-center items-start gap-x-2 w-full", isMinimized && 'mt-0')}>
                                        {bed.patient && !isMinimized && <div className="mt-1 w-full"><PatientStatusIcons patient={bed.patient} isMinimized={isMinimized} /></div>}
                                        {bed.patient && isMinimized && <PatientStatusIcons patient={bed.patient} isMinimized={isMinimized} />}
                                    </div>
                                </CardHeader>
                                <CardContent className={cn('flex-grow flex flex-col justify-between p-2 pt-0 gap-1 w-full', !isMinimized && bed.status && 'pl-8', isMinimized ? "p-2 pt-0" : "")}>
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
                                        <div className={cn("pt-1 flex-grow flex items-end justify-center", isMinimized && "pb-1")}>
                                             {isMinimized && hasMultipleCriticals ? (
                                                <div className="animate-pulse bg-red-500 text-white rounded-full px-3 py-1 text-xs font-bold">
                                                    CRITICAL
                                                </div>
                                            ) : (
                                                <div className="flex flex-wrap gap-1 justify-center">
                                                    {criticalValuesArray.map((value, index) => (
                                                        <div key={index} className="inline-block border border-red-600 text-red-600 rounded-full px-2 py-0.5 text-xs font-semibold">
                                                            {value}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full p-2">
                                        {bed.isBooked ? (
                                            <div
                                                className={cn("flex flex-col items-center gap-1 text-blue-800", accessLevel === 'edit' && "cursor-pointer")}
                                                onClick={(e) => {
                                                    if(accessLevel === 'edit') {
                                                        e.stopPropagation();
                                                        handleBedExtraStatusChange(hall.id, bed.id, { isBooked: false });
                                                    }
                                                }}
                                            >
                                                <Bookmark className="h-6 w-6" />
                                                <p className="font-semibold text-xs">Booked</p>
                                            </div>
                                        ) : bed.isUnavailable ? (
                                            <div
                                                className={cn("flex flex-col items-center gap-1 text-gray-800", accessLevel === 'edit' && "cursor-pointer")}
                                                onClick={(e) => {
                                                    if(accessLevel === 'edit') {
                                                        e.stopPropagation();
                                                        handleBedExtraStatusChange(hall.id, bed.id, { isUnavailable: false });
                                                    }
                                                }}
                                            >
                                                <Wrench className="h-6 w-6" />
                                                <p className="font-semibold text-xs">Unavailable</p>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center space-y-2">
                                                <p className="text-muted-foreground font-semibold text-sm">Empty</p>
                                                {accessLevel === 'edit' && (
                                                    <div onClick={(e) => e.stopPropagation()}>
                                                        <div className="flex items-center space-x-2">
                                                            <Checkbox 
                                                                id={`booked-${bed.id}`} 
                                                                checked={!!bed.isBooked}
                                                                onCheckedChange={(checked) => handleBedExtraStatusChange(hall.id, bed.id, { isBooked: !!checked })}
                                                            />
                                                            <Label htmlFor={`booked-${bed.id}`} className="text-xs">Book</Label>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Checkbox 
                                                                id={`unavailable-${bed.id}`}
                                                                checked={!!bed.isUnavailable}
                                                                onCheckedChange={(checked) => handleBedExtraStatusChange(hall.id, bed.id, { isUnavailable: !!checked })}
                                                            />
                                                            <Label htmlFor={`unavailable-${bed.id}`} className="text-xs">Block</Label>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                                </CardContent>
                            </Card>
                            )})}
                        </div>
                        </AccordionContent>
                    </AccordionItem>
                    ))}
                </Accordion>
                )}
            </ScrollArea>
        </div>

      {isPatientDetailsOpen && dialogState.bed && (
          <PatientDetailsDialog
              bed={dialogState.bed}
              open={isPatientDetailsOpen}
              onOpenChange={(open) => {
                if (!open) {
                    setIsPatientDetailsOpen(false);
                    setDialogState({bed: null, patient: null});
                    fetchICU();
                }
              }}
              onPatientSubmit={async (patientData) => {
                const isNew = !patientData.lastUpdated;
                const result = isNew 
                    ? await admitPatient(icu.id, dialogState.bed!.id, patientData)
                    : await updatePatientDetails(patientData);
                
                if (result.error) {
                    toast({ title: "Error", description: result.error, variant: "destructive" });
                } else {
                    toast({ title: "Success", description: `Patient ${isNew ? 'admitted' : 'updated'} successfully.` });
                    setIsPatientDetailsOpen(false);
                    setDialogState({bed: null, patient: null});
                    fetchICU(dialogState.bed!.id);
                }
              }}
               onPatientDischarge={async (patientId) => {
                 const result = await dischargePatient(icu.id, dialogState.bed!.id);
                 if (result.success) {
                    toast({ title: "Success", description: "Patient discharged successfully."});
                    setIsPatientDetailsOpen(false);
                    setDialogState({bed: null, patient: null});
                    fetchICU();
                 } else {
                    toast({ title: 'Error', description: result.error, variant: 'destructive' });
                 }
               }}
              onPatientUpdate={handlePatientUpdate}
              accessLevel={accessLevel}
              onOpenCalculator={openCalculator}
              onOpenHistory={(patient) => {
                  setDialogState(prev => ({...prev, patient}));
                  setIsHistoryOpen(true);
                  setIsPatientDetailsOpen(false);
              }}
              onOpenLabs={(patient) => {
                  setDialogState(prev => ({...prev, patient}));
                  setIsLabsOpen(true);
                  setIsPatientDetailsOpen(false);
              }}
          />
      )}

      {calculatorType && dialogState.patient && (
          <ScoreCalculatorDialog
              scoreType={calculatorType}
              units={icu.units || 'mg/dL'}
              age={dialogState.patient.age}
              gender={dialogState.patient.gender}
              open={!!calculatorType}
              onOpenChange={(open) => {
                 if (!open) {
                    setCalculatorType(null);
                    setIsPatientDetailsOpen(true);
                 }
              }}
              onScoreCalculated={handleScoreCalculated}
              sofaState={sofaState}
              setSofaState={setSofaState}
              apacheState={apacheState}
              setApacheState={setApacheState}
          />
      )}

      {isHistoryOpen && dialogState.patient && (
            <HistoryDialog 
              open={isHistoryOpen}
              onOpenChange={(open) => {
                if (!open) {
                  setIsHistoryOpen(false);
                  setIsPatientDetailsOpen(true);
                }
              }}
              patient={dialogState.patient}
              onPatientUpdate={(patientId, updatedPatient) => {
                 setDialogState(prev => ({ ...prev, patient: updatedPatient }));
                 fetchICU(dialogState.bed?.id);
              }}
              isParentEditing={accessLevel === 'edit'}
            />
      )}

      {isLabsOpen && dialogState.patient && (
          <LabsDialog
              open={isLabsOpen}
              onOpenChange={(open) => {
                 if (!open) {
                  setIsLabsOpen(false);
                  setIsPatientDetailsOpen(true);
                }
              }}
              patient={dialogState.patient}
              onPatientUpdate={(patientId, updatedPatient) => {
                  setDialogState(prev => ({ ...prev, patient: updatedPatient }));
                  fetchICU(dialogState.bed?.id);
              }}
              units={icu.units || 'mg/dL'}
              isParentEditing={accessLevel === 'edit'}
          />
      )}

      {isManagementOpen && (
          <HallsBedsManagementDialog
            icuId={icu.id}
            open={isManagementOpen}
            onOpenChange={setIsManagementOpen}
            onDataChanged={() => fetchICU()}
        />
      )}
    </div>
  );
}
