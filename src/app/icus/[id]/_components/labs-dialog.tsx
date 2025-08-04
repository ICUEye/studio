
'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Patient } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updatePatientDetails } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Edit, Save, Info } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface LabsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: Patient;
  onPatientUpdate: (patient: Patient) => void;
  icuId: string;
  bedId: string;
  accessLevel: 'view' | 'edit';
  units: 'mg/dL' | 'µmol/L';
  isParentEditing: boolean;
  token: string;
}

const labFields = [
    { key: 'ph', label: 'pH', unit: '' },
    { key: 'pco2', label: 'PCO2', unit: 'mmHg' },
    { key: 'hco3', label: 'HCO3', unit: 'mEq/L' },
    { key: 'po2', label: 'PO2', unit: 'mmHg' },
    { key: 'be', label: 'BE', unit: 'mEq/L' },
    { key: 'lactate', label: 'Lactate', unit: 'mmol/L' },
    { key: 'hgb', label: 'Hgb', unit: 'g/dL' },
    { key: 'wbc', label: 'WBC', unit: 'x10³/µL' },
    { key: 'platelets', label: 'Platelets', unit: 'x10³/µL' },
    { key: 'na', label: 'Na', unit: 'mEq/L' },
    { key: 'k', label: 'K', unit: 'mEq/L' },
    { key: 'cl', label: 'Cl', unit: 'mEq/L' },
    { key: 'bun', label: 'BUN', unit: 'mg/dL' },
    { key: 'cr', label: 'Cr', unit: 'dynamic' },
    { key: 'glucose', label: 'Glucose', unit: 'mg/dL' },
    { key: 'ca', label: 'Ca', unit: 'mg/dL' },
    { key: 'mg', label: 'Mg', unit: 'mg/dL' },
    { key: 'po4', label: 'PO4', unit: 'mg/dL' },
];

const criticalValueThresholds: { [key: string]: { low?: number; high?: number; message: (val: 'low' | 'high') => string } } = {
  ph: { low: 7.2, high: 7.6, message: (val) => val === 'low' ? 'Low pH' : 'High pH' },
  pco2: { low: 20, high: 60, message: (val) => val === 'low' ? 'Low PCO2' : 'High PCO2' },
  k: { low: 2.5, high: 6.5, message: (val) => val === 'low' ? 'Low K' : 'High K' },
  na: { low: 120, high: 160, message: (val) => val === 'low' ? 'Low Na' : 'High Na' },
  glucose: { low: 40, high: 500, message: (val) => val === 'low' ? 'Low Glucose' : 'High Glucose' },
  platelets: { low: 20, high: 1000, message: (val) => val === 'low' ? 'Low Platelets' : 'High Platelets' },
  wbc: { low: 2, high: 40, message: (val) => val === 'low' ? 'Low WBC' : 'High WBC' },
  hgb: { low: 7, message: (val) => 'Low Hgb' },
  lactate: { high: 4, message: (val) => 'High Lactate' },
};


export function LabsDialog({ open, onOpenChange, patient, onPatientUpdate, icuId, bedId, accessLevel, units, isParentEditing, token }: LabsDialogProps) {
  const [labs, setLabs] = useState(patient.labs || {});
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setLabs(patient.labs || {});
    setIsEditing(false); // Reset editing state when dialog opens or patient changes
  }, [open, patient]);


  const { toast } = useToast();

  const handleLabChange = (key: string, value: string) => {
    setLabs(prev => ({ ...prev, [key]: value }));
  };
  
    const getCriticalValues = (currentLabs: any, currentPatient: Patient) => {
        let criticals: string[] = [];
        for (const key in currentLabs) {
            const thresholds = criticalValueThresholds[key];
            if (!thresholds) continue;

            const value = parseFloat(currentLabs[key]);
            if (isNaN(value)) continue;

            if (thresholds.low && value < thresholds.low) {
                criticals.push(thresholds.message('low'));
            }
            if (thresholds.high && value > thresholds.high) {
                criticals.push(thresholds.message('high'));
            }
        }
        
        const existingCriticals = (currentPatient.criticalValues || '').split(',').map(s => s.trim()).filter(Boolean);
        const newCriticals = [...new Set([...existingCriticals, ...criticals])];
        
        return newCriticals.join(', ');
    };


  const handleSave = async () => {
    const updatedPatient = { ...patient, labs, criticalValues: getCriticalValues(labs, patient) };
    const result = await updatePatientDetails(icuId, bedId, updatedPatient, token);

    if (result.success) {
      onPatientUpdate(updatedPatient);
      setIsEditing(false);
      onOpenChange(false);
    } else {
      toast({
        title: 'Error',
        description: result.error,
        variant: 'destructive',
      });
    }
  };

  const calculatedValues = useMemo(() => {
        const na = parseFloat(labs.na || '0');
        const cl = parseFloat(labs.cl || '0');
        const hco3 = parseFloat(labs.hco3 || '0');
        const glucose = parseFloat(labs.glucose || '0');
        const bun = parseFloat(labs.bun || '0');
        let cr = parseFloat(labs.cr || '0');
        
        if(units === 'µmol/L' && cr) {
            cr = cr / 88.4; // Convert µmol/L to mg/dL for calculations
        }
        
        const age = patient.age || 0;
        
        const anionGapValue = (na && cl && hco3) ? (na - (cl + hco3)) : NaN;
        const anionGap = !isNaN(anionGapValue) ? anionGapValue.toFixed(2) : 'N/A';

        const osmolarity = (na && glucose && bun) ? (2 * na + glucose / 18 + bun / 2.8).toFixed(2) : 'N/A';

        let gfr = 'N/A';
        if (cr > 0 && age > 0) {
            let gfrValue = 175 * Math.pow(cr, -1.154) * Math.pow(age, -0.203);
            if (patient.gender === 'Female') {
                gfrValue *= 0.742;
            }
            gfr = gfrValue.toFixed(2);
        }
        
        const deltaRatioValue = !isNaN(anionGapValue) && hco3 && (24 - hco3 !== 0) ? (anionGapValue - 12) / (24 - hco3) : NaN;
        const deltaRatio = !isNaN(deltaRatioValue) ? deltaRatioValue.toFixed(2) : 'N/A';


        return { anionGap, osmolarity, gfr, deltaRatio };
    }, [labs, patient.age, patient.gender, units]);


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-5xl"
        onPointerDownOutside={(e) => {
          if (isEditing) {
            e.preventDefault();
          }
        }}
        onEscapeKeyDown={(e) => {
           if (isEditing) {
            e.preventDefault();
          }
        }}
        >
        <DialogHeader>
          <DialogTitle>Patient Laboratory Results</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-x-6 gap-y-4 py-4">
            {labFields.map(({ key, label, unit }) => {
                const displayUnit = unit === 'dynamic' ? units : unit;
                return (
                    <div key={key} className="space-y-2">
                        <Label htmlFor={`lab-${key}`}>
                            {label}
                            {displayUnit && <span className="text-muted-foreground ml-1 text-xs">({displayUnit})</span>}
                        </Label>
                        <Input
                            id={`lab-${key}`}
                            value={(labs as any)[key] || ''}
                            onChange={(e) => handleLabChange(key, e.target.value)}
                            disabled={!isEditing}
                            type="number"
                            step="any"
                        />
                    </div>
                )
            })}
            </div>
            <div className="mt-6 pt-4 border-t">
                <div className="flex items-center gap-2 mb-4">
                    <h3 className="font-semibold text-lg">Calculated Values</h3>
                     <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent side="right" className="max-w-xs">
                                <div className="space-y-2 p-2 text-sm">
                                   <p><strong>Anion Gap:</strong> Helps identify the cause of metabolic acidosis. (Na - (Cl + HCO3))</p>
                                   <p><strong>Delta Ratio:</strong> Differentiates between pure and mixed acid-base disorders. ((AG - 12) / (24 - HCO3))</p>
                                   <p><strong>Serum Osmolality:</strong> Measures the concentration of solutes in the blood. (2*Na + Glucose/18 + BUN/2.8)</p>
                                   <p><strong>MDRD GFR:</strong> Estimates glomerular filtration rate, a measure of kidney function.</p>
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Anion Gap</Label>
                        <Input value={calculatedValues.anionGap} disabled className="font-bold" />
                    </div>
                     <div className="space-y-2">
                        <Label>Delta Ratio</Label>
                        <Input value={calculatedValues.deltaRatio} disabled className="font-bold" />
                    </div>
                    <div className="space-y-2">
                        <Label>Serum Osmolality</Label>
                        <Input value={calculatedValues.osmolarity} disabled className="font-bold" />
                    </div>
                    <div className="space-y-2">
                        <Label>MDRD GFR</Label>
                        <Input value={calculatedValues.gfr} disabled className="font-bold" />
                    </div>
                </div>
            </div>
        </ScrollArea>
        <DialogFooter>
          {accessLevel === 'edit' && !isEditing && isParentEditing && (
            <Button onClick={() => setIsEditing(true)}>
              <Edit className="mr-2 h-4 w-4" /> Edit
            </Button>
          )}
          {isEditing && (
            <>
              <Button variant="outline" onClick={() => { setIsEditing(false); setLabs(patient.labs || {}); }}>Cancel</Button>
              <Button onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" /> Save
              </Button>
            </>
          )}
           {!isEditing && (
             <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
           )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
