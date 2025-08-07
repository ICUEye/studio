
'use client';

import { useState, useEffect, useMemo } from 'react';
import type { Patient, VitalSigns } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updatePatientDetails } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Edit, Save } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface VitalSignsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: Patient;
  onPatientUpdate: (partialPatient: Partial<Patient>) => void;
  isParentEditing: boolean;
}

const vitalFields = [
    { key: 'temperature', label: 'Temperature', unit: '°C' },
    { key: 'systolicBp', label: 'Systolic BP', unit: 'mmHg' },
    { key: 'diastolicBp', label: 'Diastolic BP', unit: 'mmHg' },
    { key: 'map', label: 'Mean Arterial Pressure', unit: 'mmHg', readonly: true },
    { key: 'heartRate', label: 'Heart Rate', unit: 'bpm' },
    { key: 'respiratoryRate', label: 'Respiratory Rate', unit: 'bpm' },
    { key: 'gcs', label: 'Glasgow Coma Scale', unit: '', min: 3, max: 15 },
    { key: 'spo2', label: 'Pulse Oximeter', unit: '%', min: 0, max: 100 },
];


export function VitalSignsDialog({ open, onOpenChange, patient, onPatientUpdate, isParentEditing }: VitalSignsDialogProps) {
  const [vitals, setVitals] = useState<VitalSigns>(patient.vitalSigns || {});
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setVitals(patient.vitalSigns || {});
    setIsEditing(false); // Reset editing state when dialog opens or patient changes
  }, [open, patient]);


  const { toast } = useToast();

  const calculatedMap = useMemo(() => {
    const sbp = Number(vitals.systolicBp);
    const dbp = Number(vitals.diastolicBp);
    if (!isNaN(sbp) && !isNaN(dbp) && sbp > 0 && dbp > 0) {
        return Math.round((1/3 * sbp) + (2/3 * dbp));
    }
    return '';
  }, [vitals.systolicBp, vitals.diastolicBp]);

  const handleVitalChange = (key: keyof VitalSigns, value: string) => {
    setVitals(prev => ({ ...prev, [key]: value }));
  };
  
  const handleSave = async () => {
    const gcs = vitals.gcs ? Number(vitals.gcs) : undefined;
    if (gcs !== undefined && (gcs < 3 || gcs > 15)) {
        toast({
            title: 'Invalid GCS',
            description: 'Glasgow Coma Scale must be between 3 and 15.',
            variant: 'destructive',
        });
        return;
    }

    const spo2 = vitals.spo2 ? Number(vitals.spo2) : undefined;
    if (spo2 !== undefined && (spo2 < 0 || spo2 > 100)) {
        toast({
            title: 'Invalid SpO2',
            description: 'Pulse Oximeter must be between 0 and 100.',
            variant: 'destructive',
        });
        return;
    }

    const dataToSave: VitalSigns = {
        ...vitals,
        map: calculatedMap,
    };
    const result = await updatePatientDetails({ id: patient.id, vitalSigns: dataToSave });

    if (result.success && result.patient) {
      onPatientUpdate({ vitalSigns: result.patient.vitalSigns });
      setIsEditing(false);
      toast({
          title: 'Success',
          description: 'Vital signs updated.'
      });
    } else {
      toast({
        title: 'Error',
        description: result.error,
        variant: 'destructive',
      });
    }
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-2xl"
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
          <DialogTitle>Patient Vital Signs</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 py-4">
            {vitalFields.map(({ key, label, unit, readonly, min, max }) => {
                const value = key === 'map' ? calculatedMap : (vitals as any)[key] || '';
                return (
                    <div key={key} className="space-y-2">
                        <Label htmlFor={`vital-${key}`}>
                            {label}
                            {unit && <span className="text-muted-foreground ml-1 text-xs">({unit})</span>}
                        </Label>
                        <Input
                            id={`vital-${key}`}
                            value={value}
                            onChange={(e) => handleVitalChange(key as keyof VitalSigns, e.target.value)}
                            disabled={!isEditing || readonly}
                            readOnly={readonly}
                            type="number"
                            step="any"
                            min={min}
                            max={max}
                            className={readonly ? "font-bold bg-muted/50" : ""}
                        />
                    </div>
                )
            })}
            </div>
        </ScrollArea>
        <DialogFooter>
          {isParentEditing && !isEditing && (
            <Button onClick={() => setIsEditing(true)}>
              <Edit className="mr-2 h-4 w-4" /> Edit
            </Button>
          )}
          {isEditing && (
            <>
              <Button variant="outline" onClick={() => { setIsEditing(false); setVitals(patient.vitalSigns || {}); }}>Cancel</Button>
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
