
'use client';

import { Bed, ICU, Patient } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Calculator, Edit, Bed as BedIcon, BookText, FlaskConical } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import { useToast } from '@/hooks/use-toast';
import { updatePatientDetails, dischargePatient, admitPatient } from '@/lib/actions';
import { ScoreCalculatorDialog } from './score-calculator-dialog';
import type { SofaState, ApacheState } from '@/lib/state';
import { HistoryDialog } from './history-dialog';
import { LabsDialog } from './labs-dialog';

const oxygenationOptions = [
    { label: 'Room Air', value: 'Room Air' },
    { label: 'Nasal Canula', value: 'Nasal Canula' },
    { label: 'SFM', value: 'SFM' },
    { label: 'Venturi', value: 'Venturi' },
    { label: 'NRM', value: 'NRM' },
    { label: 'HFNC', value: 'HFNC' },
    { label: 'CPAP', value: 'CPAP' },
    { label: 'BiPAP', value: 'BiPAP' },
    { label: 'Ventilator', value: 'Ventilator' },
    { label: 'Tracheostomy', value: 'Tracheostomy' },
];

const getInitialPatientState = (patient?: Patient): Patient => {
    const initialState: Patient = patient ? { ...patient } : {
        id: '',
        name: '',
        age: 0,
        admissionDate: new Date().toISOString(),
        gender: undefined,
        criticalValues: '',
        sofaScore: 0,
        apacheScore: 0,
        isolationRequired: false,
        canBeTransferred: false,
        vasopressors: '',
        oxygenationType: [],
        diagnosis: '',
        feeding: '',
        anticoagulant: '',
        icuFellow: '',
        plan: '',
        intubationDate: undefined,
        history: '',
        labs: {},
    };

    if (!initialState.oxygenationType || !Array.isArray(initialState.oxygenationType)) {
        initialState.oxygenationType = [];
    }
    
    if (initialState.oxygenationType.length === 0) {
        initialState.oxygenationType = ['Room Air'];
    }

    return initialState;
};

export function PatientDetailsDialog({
  icu,
  bed,
  open,
  onOpenChange,
  onPatientUpdate,
  sofaState,
  setSofaState,
  apacheState,
  setApacheState,
  accessLevel
}: {
  icu: ICU;
  bed: Bed;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPatientUpdate: () => void;
  sofaState: SofaState;
  setSofaState: Dispatch<SetStateAction<SofaState>>;
  apacheState: ApacheState;
  setApacheState: Dispatch<SetStateAction<ApacheState>>;
  accessLevel: 'view' | 'edit';
}) {
  const [patient, setPatient] = useState<Patient>(getInitialPatientState(bed.patient));
  const isNewPatient = !bed.patient?.id;

  const [isEditing, setIsEditing] = useState(isNewPatient || false);
  const [isAdmissionDateOpen, setIsAdmissionDateOpen] = useState(false);
  const [isIntubationDateOpen, setIsIntubationDateOpen] = useState(false);
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [isLabsDialogOpen, setIsLabsDialogOpen] = useState(false);

  useEffect(() => {
    if(open && !isHistoryDialogOpen && !isLabsDialogOpen) {
        setIsEditing(accessLevel === 'edit' ? (isNewPatient || false) : false);
    }
  }, [isNewPatient, accessLevel, open, isHistoryDialogOpen, isLabsDialogOpen]);

  const [admissionDate, setAdmissionDate] = useState<Date | undefined>(
    patient?.admissionDate ? new Date(patient.admissionDate) : new Date()
  );
  
  const { toast } = useToast();

  const [calculatorType, setCalculatorType] = useState<'sofa' | 'apache' | null>(null);

  useEffect(() => {
    if (open) {
        const initialState = getInitialPatientState(bed.patient);
        setPatient(initialState);
        setAdmissionDate(initialState.admissionDate ? new Date(initialState.admissionDate) : new Date());
        if(!isHistoryDialogOpen && !isLabsDialogOpen){
           setIsEditing(accessLevel === 'edit' ? (isNewPatient || false) : false);
        }
    }
  }, [bed.patient, isNewPatient, open, accessLevel, isHistoryDialogOpen, isLabsDialogOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing) return;

    if (!patient.name || !patient.id || !admissionDate || !patient.diagnosis || !patient.age || !patient.gender || !patient.icuFellow) {
        toast({
            title: "Error",
            description: "Patient Name, ID, Admission Date, Diagnosis, Age, Gender, and ICU Fellow are required.",
            variant: "destructive",
        });
        return;
    }

    const oxygenationTypeValue = Array.isArray(patient.oxygenationType) ? patient.oxygenationType : [];
    if (isVentilatorSelected && !patient.intubationDate) {
        toast({
            title: "Error",
            description: "Intubation Date is required when Ventilator is selected.",
            variant: "destructive",
        });
        return;
    }

    if (!/^\d{10}$/.test(patient.id)) {
        toast({
            title: "Error",
            description: "Patient ID must be exactly 10 digits.",
            variant: "destructive",
        });
        return;
    }

    const sofaScore = patient.sofaScore === '' || patient.sofaScore === null || patient.sofaScore === undefined ? 0 : Number(patient.sofaScore);
    if (sofaScore < 0 || sofaScore > 24) {
        toast({
            title: "Error",
            description: "SOFA score must be between 0 and 24.",
            variant: "destructive",
        });
        return;
    }

    const apacheScore = patient.apacheScore === '' || patient.apacheScore === null || patient.apacheScore === undefined ? 0 : Number(patient.apacheScore);
    if (apacheScore < 0 || apacheScore > 71) {
        toast({
            title: "Error",
            description: "APACHE II score must be between 0 and 71.",
            variant: "destructive",
        });
        return;
    }

    const patientDataToSave: Patient = {
      ...patient,
      admissionDate: admissionDate?.toISOString(),
      intubationDate: isVentilatorSelected ? patient.intubationDate : undefined,
      sofaScore: sofaScore,
      apacheScore: apacheScore,
      oxygenationType: (oxygenationTypeValue.length === 0) ? ['Room Air'] : oxygenationTypeValue,
    };

    const result = isNewPatient 
        ? await admitPatient(icu.id, bed.id, patientDataToSave)
        : await updatePatientDetails(patientDataToSave);


    if (result.error) {
        toast({
            title: "Error",
            description: result.error,
            variant: "destructive",
        });
    }

    if (result.success) {
        onPatientUpdate();
        onOpenChange(false);
    }
  };

  const handleChange = (field: keyof Patient, value: any) => {
    setPatient((prev) => (prev ? { ...prev, [field]: value } : null!));
  };
  
  const handleCheckboxChange = (field: keyof Patient, checked: boolean) => {
    setPatient((prev) => (prev ? { ...prev, [field]: checked } : null!));
  };

    const handleOxygenationChange = (optionValue: string) => {
        const currentValues = Array.isArray(patient.oxygenationType) ? patient.oxygenationType : [];
        let newValues: string[];

        if (optionValue === 'Room Air') {
            newValues = ['Room Air'];
        } else {
            if (currentValues.includes(optionValue)) {
                newValues = currentValues.filter(v => v !== optionValue);
            } else {
                newValues = [...currentValues.filter(v => v !== 'Room Air'), optionValue];
            }
        }

        if (newValues.length === 0) {
            newValues = ['Room Air'];
        }
        
        const justSelectedVentilator = !currentValues.includes('Ventilator') && newValues.includes('Ventilator');
        const justDeselectedVentilator = currentValues.includes('Ventilator') && !newValues.includes('Ventilator');

        if (justSelectedVentilator) {
             handleChange('intubationDate', undefined);
        }

        if (justDeselectedVentilator) {
            handleChange('intubationDate', undefined);
        }

        setPatient(prev => prev ? {
            ...prev,
            oxygenationType: newValues,
        } : null!);
    };

  const handleScoreCalculated = (scoreType: 'sofa' | 'apache', score: number) => {
    if (scoreType === 'sofa') {
        handleChange('sofaScore', score);
    } else {
        handleChange('apacheScore', score);
    }
    setCalculatorType(null);
  }

  const handleDischarge = async () => {
    const result = await dischargePatient(icu.id, bed.id);
    if (result.success) {
        onPatientUpdate();
        onOpenChange(false);
    } else {
        toast({
            title: 'Error',
            description: result.error,
            variant: 'destructive',
        });
    }
  };

  const handlePatientSubUpdate = (patientId: string, updatedPatient: Patient) => {
    setPatient(updatedPatient);
    onPatientUpdate();
  }

  const oxygenationTypeValue = Array.isArray(patient.oxygenationType) ? patient.oxygenationType : [];
  const isVentilatorSelected = oxygenationTypeValue.includes('Ventilator');
  const isTracheostomySelected = oxygenationTypeValue.includes('Tracheostomy');
  if (isTracheostomySelected && isVentilatorSelected && patient.intubationDate) {
      handleChange('intubationDate', undefined);
  }
  
  return (
    <>
        <Dialog open={open} onOpenChange={onOpenChange} >
        <DialogContent 
            className="max-w-3xl max-h-[90vh] overflow-y-auto"
            onPointerDownOutside={(e) => {
                if (isEditing && !isNewPatient) {
                    e.preventDefault();
                }
                 if(isHistoryDialogOpen || isLabsDialogOpen || !!calculatorType) {
                    e.preventDefault();
                }
            }}
             onInteractOutside={(e) => {
                if (isHistoryDialogOpen || isLabsDialogOpen || !!calculatorType) {
                    e.preventDefault();
                }
            }}
        >
            <DialogHeader>
            <DialogTitle>{isNewPatient ? `Add Patient to Bed ${bed.name}` : `Patient Details - ${bed.name}`}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
                        <div className="space-y-2 sm:col-span-2 md:col-span-1">
                            <Label htmlFor="patient-name">Patient Name</Label>
                            <Input id="patient-name" value={patient.name} onChange={(e) => handleChange('name', e.target.value)} required disabled={!isEditing} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="patient-id">Patient ID</Label>
                            <Input 
                                id="patient-id" 
                                value={patient.id || ''} 
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (/^\d{0,10}$/.test(value)) {
                                        handleChange('id', value);
                                    }
                                }}
                                maxLength={10}
                                required
                                disabled={!isEditing || !isNewPatient}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="gender">Gender</Label>
                            <Select value={patient.gender} onValueChange={(value) => handleChange('gender', value)} required disabled={!isEditing}>
                                <SelectTrigger id="gender">
                                    <SelectValue placeholder="Select" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Male">Male</SelectItem>
                                    <SelectItem value="Female">Female</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="age">Age</Label>
                            <Input id="age" type="number" value={patient.age} onChange={(e) => handleChange('age', parseInt(e.target.value))} required disabled={!isEditing} />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                        <div className="space-y-2">
                            <Label htmlFor="admission-date">Admission Date</Label>
                            <Popover open={isAdmissionDateOpen} onOpenChange={setIsAdmissionDateOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !admissionDate && "text-muted-foreground"
                                    )}
                                    disabled={!isEditing}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {admissionDate ? format(admissionDate, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar mode="single" selected={admissionDate} onSelect={(date) => { setAdmissionDate(date); setIsAdmissionDateOpen(false); }} initialFocus />
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="sofa-score">SOFA Score</Label>
                            <div className="flex items-center gap-2">
                                <Input id="sofa-score" type="number" value={patient.sofaScore ?? ''} onChange={(e) => handleChange('sofaScore', e.target.value)} disabled={!isEditing}/>
                                <Button type="button" variant="outline" size="icon" onClick={() => setCalculatorType('sofa')} disabled={!isEditing}><Calculator className="h-4 w-4" /></Button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="apache-score">APACHE II Score</Label>
                            <div className="flex items-center gap-2">
                                <Input id="apache-score" type="number" value={patient.apacheScore ?? ''} onChange={(e) => handleChange('apacheScore', e.target.value)} disabled={!isEditing}/>
                                <Button type="button" variant="outline" size="icon" onClick={() => setCalculatorType('apache')} disabled={!isEditing}><Calculator className="h-4 w-4" /></Button>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="space-y-2 flex-1">
                            <Label htmlFor="vasopressors">Vasopressors</Label>
                            <Input id="vasopressors" value={patient.vasopressors || ''} onChange={(e) => handleChange('vasopressors', e.target.value)} disabled={!isEditing}/>
                        </div>
                        <div className="space-y-2 flex-1">
                            <Label htmlFor="feeding">Feeding</Label>
                            <Input id="feeding" value={patient.feeding || ''} onChange={(e) => handleChange('feeding', e.target.value)} disabled={!isEditing}/>
                        </div>
                        <div className="space-y-2 flex-1">
                            <Label htmlFor="anticoagulant">Anticoagulant</Label>
                            <Input id="anticoagulant" value={patient.anticoagulant || ''} onChange={(e) => handleChange('anticoagulant', e.target.value)} disabled={!isEditing}/>
                        </div>
                    </div>
                    
                    <div className="w-full flex flex-col md:flex-row gap-4 lg:col-span-3">
                        <div className="flex-1 min-w-[200px] space-y-2">
                            <Label>Oxygenation Type</Label>
                             <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border p-4 h-fit">
                                {oxygenationOptions.map(option => (
                                    <div key={option.value} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`oxygenation-${option.value}`}
                                            checked={oxygenationTypeValue.includes(option.value)}
                                            onCheckedChange={() => handleOxygenationChange(option.value)}
                                            disabled={!isEditing}
                                        />
                                        <Label htmlFor={`oxygenation-${option.value}`} className={cn("font-normal", !isEditing && "text-muted-foreground")}>
                                            {option.label}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="flex-1 min-w-[200px] space-y-2">
                            {isVentilatorSelected && !isTracheostomySelected && (
                            <div className="space-y-2">
                                <Label htmlFor="intubation-date">Intubation Date</Label>
                                <Popover open={isIntubationDateOpen} onOpenChange={setIsIntubationDateOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                        variant={"outline"}
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !patient.intubationDate && "text-muted-foreground"
                                        )}
                                        disabled={!isEditing}
                                        >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {patient.intubationDate ? format(new Date(patient.intubationDate), "PPP") : <span>Pick a date</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar 
                                            mode="single" 
                                            selected={patient.intubationDate ? new Date(patient.intubationDate) : undefined} 
                                            onSelect={(date) => { handleChange('intubationDate', date?.toISOString()); setIsIntubationDateOpen(false); }} 
                                            initialFocus 
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            )}
                            <div className="space-y-2 pt-2">
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="isolation" checked={patient.isolationRequired} onCheckedChange={(checked) => handleCheckboxChange('isolationRequired', !!checked)} disabled={!isEditing}/>
                                    <Label htmlFor="isolation" className={cn(!isEditing && "text-muted-foreground")}>Isolation Required</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="transfer" checked={patient.canBeTransferred} onCheckedChange={(checked) => handleCheckboxChange('canBeTransferred', !!checked)} disabled={!isEditing}/>
                                    <Label htmlFor="transfer" className={cn(!isEditing && "text-muted-foreground")}>Can be Transfer</Label>
                                </div>
                            </div>
                             <div className="flex items-center gap-2 pt-2">
                                <Label htmlFor="icu-fellow" className="whitespace-nowrap">ICU Fellow</Label>
                                <div className="relative w-full max-w-[200px]">
                                    <Input 
                                        id="icu-fellow" 
                                        value={patient.icuFellow || ''} 
                                        onChange={(e) => handleChange('icuFellow', e.target.value)} 
                                        required 
                                        className="pl-9"
                                        disabled={!isEditing}
                                    />
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                                        Dr.
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 lg:col-span-3">
                         <div className="space-y-2">
                            <Label htmlFor="critical-values">Critical Values</Label>
                            <Textarea id="critical-values" value={patient.criticalValues || ''} onChange={(e) => handleChange('criticalValues', e.target.value)} className="min-h-[80px]" disabled={!isEditing}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="diagnosis">Diagnosis</Label>
                            <Textarea id="diagnosis" value={patient.diagnosis || ''} onChange={(e) => handleChange('diagnosis', e.target.value)} className="min-h-[80px]" required disabled={!isEditing}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="plan">Plan</Label>
                            <Textarea id="plan" value={patient.plan || ''} onChange={(e) => handleChange('plan', e.target.value)} className="min-h-[80px]" disabled={!isEditing}/>
                        </div>
                    </div>
                </div>

                <DialogFooter className="mt-6 flex-wrap justify-between sm:justify-between gap-y-2">
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" onClick={() => setIsHistoryDialogOpen(true)}>
                            <BookText className="mr-2 h-4 w-4" />
                            History
                        </Button>
                        <Button type="button" onClick={() => setIsLabsDialogOpen(true)}>
                            <FlaskConical className="mr-2 h-4 w-4" />
                            Labs
                        </Button>
                        {!isNewPatient && isEditing && (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button type="button" variant="outline">
                                        <BedIcon className="mr-2 h-4 w-4" />
                                        Discharge
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will discharge the patient from the bed. This action cannot be undone.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleDischarge}>Discharge</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}
                    </div>
                    
                    <div className="flex justify-end flex-wrap gap-2">
                        {isEditing ? (
                            <>
                                <Button type="button" variant="outline" onClick={() => {
                                    if (isNewPatient) {
                                        onOpenChange(false)
                                    } else {
                                        setIsEditing(false)
                                        // Reset state to original patient data on cancel
                                        const originalState = getInitialPatientState(bed.patient);
                                        setPatient(originalState);
                                        setAdmissionDate(originalState.admissionDate ? new Date(originalState.admissionDate) : new Date());
                                    }
                                }}>Cancel</Button>
                                <Button type="submit">Save Changes</Button>
                            </>
                        ) : (
                            <>
                                {accessLevel === 'edit' &&
                                <Button type="button" onClick={() => setIsEditing(true)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                </Button>
                                }
                                <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
                            </>
                        )}
                    </div>
                </DialogFooter>
            </form>
        </DialogContent>
        </Dialog>
        {calculatorType && (
            <ScoreCalculatorDialog
                scoreType={calculatorType}
                units={icu.units || 'mg/dL'}
                age={patient.age}
                gender={patient.gender}
                open={!!calculatorType}
                onOpenChange={(open) => {
                    if (!open) {
                        setCalculatorType(null);
                    }
                }}
                onScoreCalculated={handleScoreCalculated}
                sofaState={sofaState}
                setSofaState={setSofaState}
                apacheState={apacheState}
                setApacheState={setApacheState}
            />
        )}
        {isHistoryDialogOpen && (
             <HistoryDialog 
                open={isHistoryDialogOpen}
                onOpenChange={setIsHistoryDialogOpen}
                patient={patient}
                onPatientUpdate={handlePatientSubUpdate}
                isParentEditing={isEditing}
             />
        )}
        {isLabsDialogOpen && (
            <LabsDialog
                open={isLabsDialogOpen}
                onOpenChange={setIsLabsDialogOpen}
                patient={patient}
                onPatientUpdate={handlePatientSubUpdate}
                units={icu.units || 'mg/dL'}
                isParentEditing={isEditing}
            />
        )}
    </>
  );
}

    

    