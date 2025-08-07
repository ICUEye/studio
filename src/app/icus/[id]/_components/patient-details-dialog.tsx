
'use client';

import { Bed, Patient, VitalSigns } from '@/lib/types';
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
import { CalendarIcon, Calculator, Edit, Bed as BedIcon, BookText, FlaskConical, Save, HeartPulse } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { ScoreCalculatorDialog } from './score-calculator-dialog';
import { SofaState, ApacheState, initialSofaState, initialApacheState } from '@/lib/state';
import { HistoryDialog } from './history-dialog';
import { LabsDialog } from './labs-dialog';
import { VitalSignsDialog } from './vital-signs-dialog';
import { useToast } from '@/hooks/use-toast';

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

const getInitialPatientState = (patient?: Patient | null): Patient => {
    const newPatientDefaults: Patient = {
        id: '',
        name: '',
        age: 0,
        admissionDate: new Date().toISOString(),
        diagnosis: '',
        icuFellow: '',
        oxygenationType: ['Room Air'],
        gender: undefined,
        criticalValues: '',
        sofaScore: undefined,
        apacheScore: undefined,
        isolationRequired: false,
        canBeTransferred: false,
        vasopressors: '',
        feeding: '',
        anticoagulant: '',
        plan: '',
        intubationDate: undefined,
        history: '',
        labs: {},
        vitalSigns: {},
    };
     if (patient) {
        // Deep copy to avoid mutation issues
        const patientCopy = JSON.parse(JSON.stringify(patient));
        // Ensure scores are numbers or undefined, not empty strings
        patientCopy.sofaScore = patientCopy.sofaScore === '' ? undefined : Number(patientCopy.sofaScore);
        patientCopy.apacheScore = patientCopy.apacheScore === '' ? undefined : Number(patientCopy.apacheScore);
        patientCopy.vitalSigns = patientCopy.vitalSigns || {};
        return patientCopy;
    }
    return newPatientDefaults;
};

export function PatientDetailsDialog({
  bed,
  hallName,
  initialPatient,
  open,
  onOpenChange,
  onPatientSubmit,
  onPatientDischarge,
  accessLevel,
  units,
}: {
  bed: Bed;
  hallName?: string;
  initialPatient: Patient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPatientSubmit: (patient: Patient) => Promise<any>;
  onPatientDischarge: (patientId: string) => Promise<any>;
  accessLevel: 'view' | 'edit';
  units: 'mg/dL' | 'µmol/L';
}) {
  const [patient, setPatient] = useState<Patient>(getInitialPatientState(initialPatient));
  const isNew = !initialPatient;
  const { toast } = useToast();

  const [isEditing, setIsEditing] = useState(isNew || false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAdmissionDateOpen, setIsAdmissionDateOpen] = useState(false);
  const [isIntubationDateOpen, setIsIntubationDateOpen] = useState(false);
  const [subDialog, setSubDialog] = useState<'history' | 'labs' | 'vitals' | 'sofa' | 'apache' | null>(null);

  // Load saved calculator state from local storage on component mount
  const [sofaState, setSofaState] = useState<SofaState>(initialSofaState);
  const [apacheState, setApacheState] = useState<ApacheState>(initialApacheState);

  useEffect(() => {
    try {
      const savedSofa = localStorage.getItem('sofaState');
      if (savedSofa) setSofaState(JSON.parse(savedSofa));
      const savedApache = localStorage.getItem('apacheState');
      if (savedApache) setApacheState(JSON.parse(savedApache));
    } catch (error) {
      console.error("Failed to parse calculator state from localStorage", error);
    }
  }, []);

  const onPatientUpdate = useCallback((partialPatient: Partial<Patient>) => {
    setPatient(prev => ({ ...prev, ...partialPatient }));
  }, []);

  useEffect(() => {
    setPatient(getInitialPatientState(initialPatient));
    setIsEditing(accessLevel === 'edit' ? isNew : false);
  }, [initialPatient?.id, open, accessLevel, isNew]);


 const handleFinalSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing) return;
    setIsSubmitting(true);
    await onPatientSubmit(patient);
    setIsSubmitting(false);
  }, [isEditing, patient, onPatientSubmit]);

  const handleChange = (field: keyof Patient, value: any) => {
    setPatient(prev => ({ ...prev, [field]: value }));
  };
  
  const handleCheckboxChange = (field: keyof Patient, checked: boolean) => {
    handleChange(field, checked);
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
    
    let updatedPatient = { ...patient, oxygenationType: newValues };
    
    const justSelectedVentilator = !currentValues.includes('Ventilator') && newValues.includes('Ventilator');
    if (justSelectedVentilator) {
         updatedPatient.intubationDate = undefined;
    }

    const isTracheostomySelected = newValues.includes('Tracheostomy');
    if (isTracheostomySelected && newValues.includes('Ventilator')) {
        updatedPatient.intubationDate = undefined;
    }
    setPatient(updatedPatient);
  };

  const handleScoreCalculated = (scoreType: 'sofa' | 'apache', score: number) => {
        handleChange(scoreType === 'sofa' ? 'sofaScore' : 'apacheScore', score);
        setSubDialog(null);
  };

  const admissionDate = patient?.admissionDate ? new Date(patient.admissionDate) : undefined;
  const oxygenationTypeValue = Array.isArray(patient.oxygenationType) ? patient.oxygenationType : [];
  const isVentilatorSelected = oxygenationTypeValue.includes('Ventilator');
  const isTracheostomySelected = oxygenationTypeValue.includes('Tracheostomy');
  
  const handleDialogInteraction = (e: Event) => {
    if (isEditing && !isNew) {
      e.preventDefault();
    }
  };

  if (!open) return null;

  return (
        <>
        <Dialog open={open} onOpenChange={onOpenChange} >
        <DialogContent 
            className="max-w-4xl max-h-[90vh] overflow-y-auto"
            onPointerDownOutside={handleDialogInteraction}
            onEscapeKeyDown={handleDialogInteraction}
        >
            <DialogHeader>
              <DialogTitle>
                {isNew 
                    ? `Add Patient to Bed ${bed.name} in Hall ${hallName}` 
                    : `Patient Details - Bed ${bed.name} - Hall ${hallName}`
                }
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleFinalSave}>
                <div className="space-y-4 py-4">
                  {isNew ? (
                    <div className="space-y-4">
                       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                            <div className="space-y-2 lg:col-span-2">
                                <Label htmlFor="patient-name">Patient Name</Label>
                                <Input id="patient-name" value={patient.name} onChange={(e) => handleChange('name', e.target.value)} required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="patient-id">Patient ID</Label>
                                <Input 
                                    id="patient-id" 
                                    value={patient.id || ''} 
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^\d*$/.test(value)) {
                                            handleChange('id', value);
                                        }
                                    }}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="age">Age</Label>
                                <Input id="age" type="number" value={patient.age || ''} onChange={(e) => handleChange('age', parseInt(e.target.value) || 0)} required />
                            </div>
                             <div className="space-y-2">
                                  <Label htmlFor="gender">Gender</Label>
                                  <Select value={patient.gender} onValueChange={(value) => handleChange('gender', value)} required>
                                      <SelectTrigger id="gender">
                                          <SelectValue placeholder="Select" />
                                      </SelectTrigger>
                                      <SelectContent>
                                          <SelectItem value="Male">Male</SelectItem>
                                          <SelectItem value="Female">Female</SelectItem>
                                      </SelectContent>
                                  </Select>
                              </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                                        >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {admissionDate ? format(admissionDate, "PPP") : <span>Pick a date</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar mode="single" selected={admissionDate} onSelect={(date) => { if(date) handleChange('admissionDate', date.toISOString()); setIsAdmissionDateOpen(false); }} initialFocus />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="diagnosis">Diagnosis</Label>
                                <Input id="diagnosis" value={patient.diagnosis || ''} onChange={(e) => handleChange('diagnosis', e.target.value)} required/>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="icu-fellow">ICU Fellow</Label>
                                <div className="relative w-full">
                                <Input 
                                    id="icu-fellow" 
                                    value={patient.icuFellow || ''} 
                                    onChange={(e) => handleChange('icuFellow', e.target.value)} 
                                    required 
                                    className="pl-9"
                                />
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                                    Dr.
                                </span>
                                </div>
                            </div>
                        </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                        {/* ROW 1 */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="space-y-2">
                                <Label htmlFor="patient-name">Patient Name</Label>
                                <Input id="patient-name" value={patient.name} onChange={(e) => handleChange('name', e.target.value)} required disabled={!isEditing} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="patient-id">Patient ID</Label>
                                <Input id="patient-id" value={patient.id || ''}  disabled />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="age">Age</Label>
                                <Input id="age" type="number" value={patient.age || ''} onChange={(e) => handleChange('age', parseInt(e.target.value) || 0)} required disabled={!isEditing} />
                            </div>
                             <div className="space-y-2">
                                  <Label htmlFor="gender">Gender</Label>
                                  <Select value={patient.gender} onValueChange={(value) => handleChange('gender', value)} disabled={!isEditing}>
                                      <SelectTrigger id="gender">
                                          <SelectValue placeholder="Select" />
                                      </SelectTrigger>
                                      <SelectContent>
                                          <SelectItem value="Male">Male</SelectItem>
                                          <SelectItem value="Female">Female</SelectItem>
                                      </SelectContent>
                                  </Select>
                              </div>
                        </div>
                         {/* ROW 2 */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="space-y-2">
                                <Label htmlFor="admission-date">Admission Date</Label>
                                <Popover open={isAdmissionDateOpen} onOpenChange={setIsAdmissionDateOpen}>
                                    <PopoverTrigger asChild>
                                        <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !admissionDate && "text-muted-foreground")} disabled={!isEditing}>
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {admissionDate ? format(admissionDate, "PPP") : <span>Pick a date</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar mode="single" selected={admissionDate} onSelect={(date) => { if(date) handleChange('admissionDate', date.toISOString()); setIsAdmissionDateOpen(false); }} initialFocus />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="diagnosis">Diagnosis</Label>
                                <Textarea id="diagnosis" value={patient.diagnosis || ''} onChange={(e) => handleChange('diagnosis', e.target.value)} className="min-h-[40px] h-10" required disabled={!isEditing}/>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="sofa-score">SOFA Score</Label>
                                <div className="flex items-center gap-2">
                                    <Input id="sofa-score" type="number" value={patient.sofaScore ?? ''} onChange={(e) => handleChange('sofaScore', e.target.value ? Number(e.target.value) : undefined)} disabled={!isEditing}/>
                                    <Button type="button" variant="outline" size="icon" onClick={() => setSubDialog('sofa')} disabled={!isEditing}><Calculator className="h-4 w-4" /></Button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="apache-score">APACHE II Score</Label>
                                <div className="flex items-center gap-2">
                                    <Input id="apache-score" type="number" value={patient.apacheScore ?? ''} onChange={(e) => handleChange('apacheScore', e.target.value ? Number(e.target.value) : undefined)} disabled={!isEditing}/>
                                    <Button type="button" variant="outline" size="icon" onClick={() => setSubDialog('apache')} disabled={!isEditing}><Calculator className="h-4 w-4" /></Button>
                                </div>
                            </div>
                        </div>
                         {/* ROW 3 */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="vasopressors">Vasopressors</Label>
                                <Input id="vasopressors" value={patient.vasopressors || ''} onChange={(e) => handleChange('vasopressors', e.target.value)} disabled={!isEditing}/>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="feeding">Feeding</Label>
                                <Input id="feeding" value={patient.feeding || ''} onChange={(e) => handleChange('feeding', e.target.value)} disabled={!isEditing}/>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="anticoagulant">Anticoagulant</Label>
                                <Input id="anticoagulant" value={patient.anticoagulant || ''} onChange={(e) => handleChange('anticoagulant', e.target.value)} disabled={!isEditing}/>
                            </div>
                        </div>
                        {/* ROW 4 */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="lg:col-span-2 space-y-2">
                                <Label>Oxygenation Type</Label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 rounded-md border p-4 h-fit">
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
                            <div className="space-y-4">
                                 {isVentilatorSelected && !isTracheostomySelected && (
                                  <div className="space-y-2">
                                      <Label htmlFor="intubation-date">Intubation Date</Label>
                                      <Popover open={isIntubationDateOpen} onOpenChange={setIsIntubationDateOpen}>
                                          <PopoverTrigger asChild>
                                              <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !patient.intubationDate && "text-muted-foreground")} disabled={!isEditing}>
                                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                                  {patient.intubationDate ? format(new Date(patient.intubationDate), "PPP") : <span>Pick a date</span>}
                                              </Button>
                                          </PopoverTrigger>
                                          <PopoverContent className="w-auto p-0">
                                              <Calendar mode="single" selected={patient.intubationDate ? new Date(patient.intubationDate) : undefined} onSelect={(date) => { if (date) handleChange('intubationDate', date.toISOString()); setIsIntubationDateOpen(false); }} initialFocus />
                                          </PopoverContent>
                                      </Popover>
                                  </div>
                                  )}
                                <div className="space-y-2 pt-2">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox id="isolation" checked={!!patient.isolationRequired} onCheckedChange={(checked) => handleCheckboxChange('isolationRequired', !!checked)} disabled={!isEditing}/>
                                        <Label htmlFor="isolation" className={cn(!isEditing && "text-muted-foreground")}>Isolation Required</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Checkbox id="transfer" checked={!!patient.canBeTransferred} onCheckedChange={(checked) => handleCheckboxChange('canBeTransferred', !!checked)} disabled={!isEditing}/>
                                        <Label htmlFor="transfer" className={cn(!isEditing && "text-muted-foreground")}>Can be Transfer</Label>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="icu-fellow">ICU Fellow</Label>
                                    <div className="relative w-full">
                                    <Input id="icu-fellow" value={patient.icuFellow || ''} onChange={(e) => handleChange('icuFellow', e.target.value)} required className="pl-9" disabled={!isEditing}/>
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                                        Dr.
                                    </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                         {/* ROW 5 */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="critical-values">Critical Values</Label>
                                <Textarea id="critical-values" value={patient.criticalValues || ''} onChange={(e) => handleChange('criticalValues', e.target.value)} className="min-h-[80px]" disabled={!isEditing}/>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="plan">Plan</Label>
                                <Textarea id="plan" value={patient.plan || ''} onChange={(e) => handleChange('plan', e.target.value)} className="min-h-[80px]" disabled={!isEditing}/>
                            </div>
                        </div>
                    </div>
                  )}
                </div>

                <DialogFooter className="mt-6 flex-wrap justify-between sm:justify-between gap-y-2">
                    <div className="flex flex-wrap gap-2">
                       {!isNew && (
                         <>
                            <Button type="button" onClick={() => setSubDialog('history')} disabled={isSubmitting}>
                                <BookText className="mr-2 h-4 w-4" />
                                History
                            </Button>
                            <Button type="button" onClick={() => setSubDialog('labs')} disabled={isSubmitting}>
                                <FlaskConical className="mr-2 h-4 w-4" />
                                Labs
                            </Button>
                             <Button type="button" onClick={() => setSubDialog('vitals')} disabled={isSubmitting}>
                                <HeartPulse className="mr-2 h-4 w-4" />
                                Vital Signs
                            </Button>
                            {isEditing && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button type="button" variant="outline" disabled={isSubmitting}>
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
                                        <AlertDialogAction onClick={() => onPatientDischarge(patient.id)}>Discharge</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            )}
                         </>
                       )}
                    </div>
                    
                    <div className="flex justify-end flex-wrap gap-2">
                        {isEditing ? (
                            <>
                                {!isNew && accessLevel === 'edit' ? (
                                    <Button type="button" variant="outline" onClick={() => {
                                        setIsEditing(false);
                                        setPatient(getInitialPatientState(initialPatient));
                                    }} disabled={isSubmitting}>Cancel</Button>
                                ) : isNew && (
                                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
                                )}
                                <Button type="submit" disabled={isSubmitting}>
                                  <Save className="mr-2 h-4 w-4" /> 
                                  {isSubmitting ? 'Saving...' : isNew ? 'Admit Patient' : 'Save & Close'}
                                </Button>
                            </>
                        ) : (
                            <>
                                {accessLevel === 'edit' && !isNew &&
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
        
        {subDialog === 'history' && (
            <HistoryDialog
                open={subDialog === 'history'}
                onOpenChange={(open) => !open && setSubDialog(null)}
                patient={patient}
                onPatientUpdate={onPatientUpdate}
                isParentEditing={isEditing}
            />
        )}
        {subDialog === 'labs' && (
            <LabsDialog
                open={subDialog === 'labs'}
                onOpenChange={(open) => !open && setSubDialog(null)}
                patient={patient}
                onPatientUpdate={onPatientUpdate}
                units={units}
                isParentEditing={isEditing}
            />
        )}
        {subDialog === 'vitals' && (
            <VitalSignsDialog
                open={subDialog === 'vitals'}
                onOpenChange={(open) => !open && setSubDialog(null)}
                patient={patient}
                onPatientUpdate={onPatientUpdate}
                isParentEditing={isEditing}
            />
        )}
        {(subDialog === 'sofa' || subDialog === 'apache') && (
            <ScoreCalculatorDialog
                scoreType={subDialog as 'sofa' | 'apache'}
                patientData={patient}
                open={subDialog === 'sofa' || subDialog === 'apache'}
                onOpenChange={(open) => !open && setSubDialog(null)}
                onScoreCalculated={handleScoreCalculated}
                sofaState={sofaState}
                setSofaState={setSofaState}
                apacheState={apacheState}
                setApacheState={setApacheState}
                units={units}
            />
        )}
        </>
  );
}

    