
'use client';

import { useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { addICU } from '@/lib/actions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? 'Adding...' : 'Add ICU'}
    </Button>
  );
}

const passwordPolicyText = "Must be at least 8 characters, with one uppercase, one lowercase, one number, and one special character.";

export function AddICUForm({ onIcuAdded }: { onIcuAdded: () => void }) {
  const [state, setState] = useState<{success?: boolean, error?: string} | null>(null);
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.success) {
      toast({
          title: "Success",
          description: "ICU added successfully.",
      });
      formRef.current?.reset();
      onIcuAdded();
    }
    if (state.error) {
      toast({
        title: "Error",
        description: state.error,
        variant: "destructive",
      });
    }
  }, [state, toast, onIcuAdded]);

  const formAction = async (formData: FormData) => {
    const result = await addICU(formData);
    setState(result);
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
                <Label htmlFor="name">ICU Name</Label>
                <Input id="name" name="name" placeholder="e.g., General ICU" required />
            </div>
             <div className="space-y-2">
                <Label htmlFor="supervisorPassword">Supervisor Password</Label>
                <Input id="supervisorPassword" name="supervisorPassword" type="password" required autoComplete="new-password" />
                <p className="text-xs text-muted-foreground">{passwordPolicyText}</p>
            </div>
            <div className="space-y-2">
                <Label htmlFor="peekPassword">Peek Password (View-only)</Label>
                <Input id="peekPassword" name="peekPassword" type="password" required autoComplete="new-password" />
                <p className="text-xs text-muted-foreground">{passwordPolicyText}</p>
            </div>
            <div className="space-y-2">
                <Label htmlFor="editPassword">Edit Password (Full access)</Label>
                <Input id="editPassword" name="editPassword" type="password" required autoComplete="new-password" />
                <p className="text-xs text-muted-foreground">{passwordPolicyText}</p>
            </div>
        </div>
        <div className="mt-6 flex justify-end">
             <SubmitButton />
        </div>
    </form>
  );
}
