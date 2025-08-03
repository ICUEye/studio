
'use client';

import { useState } from 'react';
import type { Patient } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updatePatientDetails } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Edit, Save } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface LabsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: Patient;
  onPatientUpdate: (patient: Patient) => void;
  icuId: string;
  bedId: string;
  accessLevel: 'view' | 'edit';
}

const labFields = [
    { key: 'ph', label: 'pH' },
    { key: 'pco2', label: 'PCO2' },
    { key: 'hco3', label: 'HCO3' },
    { key: 'po2', label: 'PO2' },
    { key: 'be', label: 'BE' },
    { key: 'lactate', label: 'Lactate' },
    { key: 'hgb', label: 'Hgb' },
    { key: 'wbc', label: 'WBC' },
    { key: 'platelets', label: 'Platelets' },
    { key: 'na', label: 'Na' },
    { key: 'k', label: 'K' },
    { key: 'cl', label: 'Cl' },
    { key: 'bun', label: 'BUN' },
    { key: 'cr', label: 'Cr' },
    { key: 'glucose', label: 'Glucose' },
    { key: 'ca', label: 'Ca' },
    { key: 'mg', label: 'Mg' },
    { key: 'po4', label: 'PO4' },
];

export function LabsDialog({ open, onOpenChange, patient, onPatientUpdate, icuId, bedId, accessLevel }: LabsDialogProps) {
  const [labs, setLabs] = useState(patient.labs || {});
  const [isEditing, setIsEditing] = useState(accessLevel === 'edit');
  const { toast } = useToast();

  const handleLabChange = (key: string, value: string) => {
    setLabs(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    const updatedPatient = { ...patient, labs };
    const result = await updatePatientDetails(icuId, bedId, updatedPatient);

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Patient Laboratory Results</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4 py-4">
            {labFields.map(({ key, label }) => (
                <div key={key} className="space-y-2">
                <Label htmlFor={`lab-${key}`}>{label}</Label>
                <Input
                    id={`lab-${key}`}
                    value={(labs as any)[key] || ''}
                    onChange={(e) => handleLabChange(key, e.target.value)}
                    disabled={!isEditing}
                />
                </div>
            ))}
            </div>
        </ScrollArea>
        <DialogFooter>
          {accessLevel === 'edit' && !isEditing && (
            <Button onClick={() => setIsEditing(true)}>
              <Edit className="mr-2 h-4 w-4" /> Edit
            </Button>
          )}
          {isEditing && (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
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
