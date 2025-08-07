
'use client';

import { useState, useEffect } from 'react';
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
    { key: 'map', label: 'Mean Arterial Pressure', unit: 'mmHg' },
    { key: 'heartRate', label: 'Heart Rate', unit: 'bpm' },
    { key: 'respiratoryRate', label: 'Respiratory Rate', unit: 'bpm' },
    { key: 'gcs', label: 'Glasgow Coma Scale', unit: '' },
];


export function VitalSignsDialog({ open, onOpenChange, patient, onPatientUpdate, isParentEditing }: VitalSignsDialogProps) {
  const [vitals, setVitals] = useState<VitalSigns>(patient.vitalSigns || {});
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setVitals(patient.vitalSigns || {});
    setIsEditing(false); // Reset editing state when dialog opens or patient changes
  }, [open, patient]);


  const { toast } = useToast();

  const handleVitalChange = (key: keyof VitalSigns, value: string) => {
    setVitals(prev => ({ ...prev, [key]: value }));
  };
  
  const handleSave = async () => {
    const result = await updatePatientDetails({ id: patient.id, vitalSigns: vitals });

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
            {vitalFields.map(({ key, label, unit }) => {
                return (
                    <div key={key} className="space-y-2">
                        <Label htmlFor={`vital-${key}`}>
                            {label}
                            {unit && <span className="text-muted-foreground ml-1 text-xs">({unit})</span>}
                        </Label>
                        <Input
                            id={`vital-${key}`}
                            value={(vitals as any)[key] || ''}
                            onChange={(e) => handleVitalChange(key as keyof VitalSigns, e.target.value)}
                            disabled={!isEditing}
                            type="number"
                            step="any"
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
