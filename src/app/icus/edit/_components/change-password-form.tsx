

'use client';

import { useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { updateAdminPassword } from '@/lib/actions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import type { ManagePasswordState } from '@/lib/types';
import { useRouter } from 'next/navigation';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Updating...' : 'Update Password'}
    </Button>
  );
}

const passwordPolicyText = "Must be at least 8 characters, with one uppercase, one lowercase, one number, and one special character.";

export function ChangePasswordForm() {
  const [state, setState] = useState<ManagePasswordState>({});
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!state || (state.success === undefined && state.error === undefined)) return;
    if (state.success) {
      toast({
        title: "Success",
        description: state.success,
      });
      formRef.current?.reset();
      router.refresh();
    }
    if (state.error) {
      toast({
        title: "Error",
        description: state.error,
        variant: "destructive",
      });
    }
  }, [state, toast, router]);

  const formAction = async (formData: FormData) => {
    const result = await updateAdminPassword(formData);
    setState(result);
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4 max-w-sm">
        <div className="space-y-2">
            <Label htmlFor="currentPassword">Current Admin Password</Label>
            <Input id="currentPassword" name="currentPassword" type="password" required />
        </div>
        <div className="space-y-2">
            <Label htmlFor="newPassword">New Admin Password</Label>
            <Input id="newPassword" name="newPassword" type="password" required />
            <p className="text-xs text-muted-foreground">{passwordPolicyText}</p>
        </div>
        <div className="flex justify-end">
             <SubmitButton />
        </div>
    </form>
  );
}
