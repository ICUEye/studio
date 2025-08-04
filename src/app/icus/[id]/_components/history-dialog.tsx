
'use client';

import { useState, useEffect } from 'react';
import type { Patient } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { updatePatientDetails } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Edit, Save } from 'lucide-react';

interface HistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: Patient;
  onPatientUpdate: (patient: Patient) => void;
  icuId: string;
  bedId: string;
  accessLevel: 'view' | 'edit';
  isParentEditing: boolean;
  token: string;
}

export function HistoryDialog({ open, onOpenChange, patient, onPatientUpdate, icuId, bedId, accessLevel, isParentEditing, token }: HistoryDialogProps) {
  const [history, setHistory] = useState(patient.history || '');
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();
  
  useEffect(() => {
    setHistory(patient.history || '');
    setIsEditing(false); // Reset editing state when dialog opens or patient changes
  }, [open, patient]);


  const handleSave = async () => {
    const updatedPatient = { ...patient, history };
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
          <DialogTitle>Patient History</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <Textarea
            value={history}
            onChange={(e) => setHistory(e.target.value)}
            disabled={!isEditing}
            className="min-h-[400px] text-base"
            placeholder="No history entered."
          />
        </div>
        <DialogFooter>
          {accessLevel === 'edit' && !isEditing && isParentEditing && (
            <Button onClick={() => setIsEditing(true)}>
              <Edit className="mr-2 h-4 w-4" /> Edit
            </Button>
          )}
          {isEditing && (
            <>
              <Button variant="outline" onClick={() => { setIsEditing(false); setHistory(patient.history || ''); }}>Cancel</Button>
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
