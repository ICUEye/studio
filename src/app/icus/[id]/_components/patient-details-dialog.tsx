
'use client';

import { Bed, Patient } from '@/lib/types';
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
import { useState, useEffect } from 'react';
import { ScoreCalculatorDialog } from './score-calculator-dialog';
import { initialSofaState, initialApacheState, SofaState, ApacheState } from '@/lib/state';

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
    const newPatientDefaults = {
        id: '',
        name: '',
        age: 0,
        admissionDate: new Date().toISOString(),
        diagnosis: '',
        icuFellow: '',
        // New patient specific defaults
        oxygenationType: ['Room Air'],
        gender: undefined,
        criticalValues: '',
        sofaScore: 0,
        apacheScore: 0,
        isolationRequired: false,
        canBeTransferred: false,
        vasopressors: '',
        feeding: '',
        anticoagulant: '',
        plan: '',
        intubationDate: undefined,
        history: '',
        labs: {},
    };
    return patient ? { ...patient } : newPatientDefaults;
};

export function PatientDetailsDialog({
  bed,
  hallName,
  patient: initialPatient,
  open,
  onOpenChange,
  onPatientSubmit,
  onPatientDischarge,
  onOpenHistory,
  onOpenLabs,
  accessLevel,
  units,
}: {
  bed: Bed;
  hallName?: string;
  patient: Patient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPatientSubmit: (patient: Patient) => void;
  onPatientDischarge: (patientId: string) => void;
  onOpenHistory: (patient: Patient) => void;
  onOpenLabs: (patient: Patient) => void;
  accessLevel: 'view' | 'edit';
  units: 'mg/dL' | 'µmol/L';
}) {
  const [patient, setPatient] = useState<Patient>(getInitialPatientState(initialPatient));
  const isNew = !initialPatient;

  const [isEditing, setIsEditing] = useState(isNew || false);
  const [isAdmissionDateOpen, setIsAdmissionDateOpen] = useState(false);
  const [isIntubationDateOpen, setIsIntubationDateOpen] = useState(false);
  const [calculatorType, setCalculatorType] = useState<'sofa' | 'apache' | null>(null);

  const [sofaState, setSofaState] = useState<SofaState>(initialSofaState);
  const [apacheState, setApacheState] = useState<ApacheState>(initialApacheState);

  useEffect(() => {
    if(open) {
        const initialState = getInitialPatientState(initialPatient);
        setPatient(initialState);
        setIsEditing(accessLevel === 'edit' ? isNew : false);
    }
  }, [initialPatient, isNew, open, accessLevel]);

  // Load saved calculator state from local storage on component mount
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

  // Save calculator state to local storage whenever it changes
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
  
  const admissionDate = patient?.admissionDate ? new Date(patient.admissionDate) : new Date();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing) return;
    onPatientSubmit(patient);
  };

  const handleChange = (field: keyof Patient, value: any) => {
    setPatient(prev => ({ ...prev, [field]: value }));
  };
  
  const handleCheckboxChange = (field: keyof Patient, checked: boolean) => {
    setPatient(prev => ({ ...prev, [field]: checked }));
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
        
        const updatedPatient = { ...patient, oxygenationType: newValues };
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
      setCalculatorType(null);
    };

    const oxygenationTypeValue = Array.isArray(patient.oxygenationType) ? patient.oxygenationType : [];
    const isVentilatorSelected = oxygenationTypeValue.includes('Ventilator');
    const isTracheostomySelected = oxygenationTypeValue.includes('Tracheostomy');

  return (
    <>
        <Dialog open={open} onOpenChange={onOpenChange} >
        <DialogContent 
            className="max-w-3xl max-h-[90vh] overflow-y-auto"
            onPointerDownOutside={(e) => {
                if (isEditing && !isNew) {
                    e.preventDefault();
                }
            }}
             onInteractOutside={(e) => {
                if (calculatorType) {
                    e.preventDefault();
                }
            }}
        >
            <DialogHeader>
              <DialogTitle>{isNew ? `Add Patient to Bed ${bed.name} in Hall ${hallName}` : `Patient Details - ${bed.name}`}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  {isNew ? (
                    <>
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
                                  disabled={!isEditing || !isNew}
                              />
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="age">Age</Label>
                              <Input id="age" type="number" value={patient.age || ''} onChange={(e) => handleChange('age', parseInt(e.target.value) || 0)} required disabled={!isEditing} />
                          </div>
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
                                      <Calendar mode="single" selected={admissionDate} onSelect={(date) => { if(date) handleChange('admissionDate', date.toISOString()); setIsAdmissionDateOpen(false); }} initialFocus />
                                  </PopoverContent>
                              </Popover>
                          </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                        <div className="space-y-2">
                            <Label htmlFor="icu-fellow">ICU Fellow</Label>
                              <div className="relative w-full">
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
                        <div className="space-y-2">
                            <Label htmlFor="diagnosis">Diagnosis</Label>
                            <Textarea id="diagnosis" value={patient.diagnosis || ''} onChange={(e) => handleChange('diagnosis', e.target.value)} className="min-h-[40px]" required disabled={!isEditing}/>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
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
                                  disabled={!isEditing || !isNew}
                              />
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="age">Age</Label>
                              <Input id="age" type="number" value={patient.age || ''} onChange={(e) => handleChange('age', parseInt(e.target.value) || 0)} required disabled={!isEditing} />
                          </div>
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
                                      <Calendar mode="single" selected={admissionDate} onSelect={(date) => { if(date) handleChange('admissionDate', date.toISOString()); setIsAdmissionDateOpen(false); }} initialFocus />
                                  </PopoverContent>
                              </Popover>
                          </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                          <div className="space-y-2">
                              <Label htmlFor="icu-fellow">ICU Fellow</Label>
                              <div className="relative w-full">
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
                          <div className="space-y-2">
                              <Label htmlFor="diagnosis">Diagnosis</Label>
                              <Textarea id="diagnosis" value={patient.diagnosis || ''} onChange={(e) => handleChange('diagnosis', e.target.value)} className="min-h-[40px]" required disabled={!isEditing}/>
                          </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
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
                          </div>
                      </div>
                      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 lg:col-span-3">
                          <div className="space-y-2">
                              <Label htmlFor="critical-values">Critical Values</Label>
                              <Textarea id="critical-values" value={patient.criticalValues || ''} onChange={(e) => handleChange('criticalValues', e.target.value)} className="min-h-[80px]" disabled={!isEditing}/>
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="plan">Plan</Label>
                              <Textarea id="plan" value={patient.plan || ''} onChange={(e) => handleChange('plan', e.target.value)} className="min-h-[80px]" disabled={!isEditing}/>
                          </div>
                      </div>
                    </>
                  )}
                </div>

                <DialogFooter className="mt-6 flex-wrap justify-between sm:justify-between gap-y-2">
                    <div className="flex flex-wrap gap-2">
                       {!isNew && (
                         <>
                            <Button type="button" onClick={() => onOpenHistory(patient)}>
                                <BookText className="mr-2 h-4 w-4" />
                                History
                            </Button>
                            <Button type="button" onClick={() => onOpenLabs(patient)}>
                                <FlaskConical className="mr-2 h-4 w-4" />
                                Labs
                            </Button>
                            {isEditing && (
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
                                {!isNew && (
                                    <Button type="button" variant="outline" onClick={() => {
                                        setIsEditing(false);
                                        setPatient(getInitialPatientState(initialPatient));
                                    }}>Cancel</Button>
                                )}
                                <Button type="submit">Save Changes</Button>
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

        {calculatorType && (
            <ScoreCalculatorDialog
                scoreType={calculatorType}
                units={units}
                age={patient.age}
                gender={patient.gender}
                open={!!calculatorType}
                onOpenChange={(open) => !open && setCalculatorType(null)}
                onScoreCalculated={handleScoreCalculated}
                sofaState={sofaState}
                setSofaState={setSofaState}
                apacheState={apacheState}
                setApacheState={setApacheState}
            />
        )}
      </>
  );
}
