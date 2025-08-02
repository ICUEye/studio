
'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { updateManagePassword } from '@/lib/actions';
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

export function ChangePasswordForm() {
  const initialState: ManagePasswordState = {};
  const [state, formAction] = useActionState(updateManagePassword, initialState);
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!state) return;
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

  return (
    <form ref={formRef} action={formAction} className="space-y-4 max-w-sm">
        <div className="space-y-2">
            <Label htmlFor="newPassword">New Management Password</Label>
            <Input id="newPassword" name="newPassword" type="password" required />
        </div>
        <div className="flex justify-end">
             <SubmitButton />
        </div>
    </form>
  );
}
