
'use client';

import type { ICU } from '@/lib/types';
import { deleteICU, updateICU } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { Pencil, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import React from 'react';

export function ICUList({ icus, onIcuChange }: { icus: ICU[], onIcuChange: () => void }) {
    if (icus.length === 0) {
        return <p className="text-muted-foreground text-center py-4">No ICUs have been added yet.</p>
    }

  return (
    <div className="flex flex-col gap-2">
      {icus.map((icu) => (
        <ICUListItem key={icu.id} icu={icu} onIcuChange={onIcuChange} />
      ))}
    </div>
  );
}

const passwordPolicyText = "Must be at least 8 characters, with one uppercase, one lowercase, one number, and one special character.";

function ICUListItem({ icu, onIcuChange }: { icu: ICU, onIcuChange: () => void }) {
    const { toast } = useToast();
    const [isEditOpen, setIsEditOpen] = React.useState(false);

    const handleDelete = async () => {
        await deleteICU(icu.id);
        toast({ title: 'Success', description: 'ICU deleted successfully.' });
        onIcuChange();
    }

    const formAction = async (formData: FormData) => {
        const result = await updateICU(formData);
        if (result?.success) {
            setIsEditOpen(false);
            onIcuChange();
            toast({ title: 'Success', description: 'ICU updated successfully.' });
        } else {
             toast({
                title: "Error",
                description: result?.error,
                variant: "destructive",
            });
        }
    }

  return (
    <div className="border rounded-lg p-3 flex items-center justify-between gap-4 hover:bg-muted/50 transition-colors">
      <p className="font-semibold flex-shrink-0 mr-4">{icu.name}</p>
      <div className="flex gap-2 items-center">
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm"><Pencil className="mr-1 h-3 w-3" /> Edit</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit ICU</DialogTitle>
                    <DialogDescription>Update the details for {icu.name}. Leave password fields blank to keep them unchanged.</DialogDescription>
                </DialogHeader>
                <form action={formAction} className="space-y-4 py-4">
                    <input type="hidden" name="id" value={icu.id} />
                    <div className="space-y-2">
                        <Label htmlFor="name">ICU Name</Label>
                        <Input id="name" name="name" defaultValue={icu.name} required className="col-span-3"/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="supervisorPassword">New Supervisor Password</Label>
                        <Input id="supervisorPassword" name="supervisorPassword" type="password" placeholder="Leave blank to keep current" className="col-span-3" autoComplete="new-password" />
                        <p className="text-xs text-muted-foreground">{passwordPolicyText}</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="peekPassword">New Peek Password</Label>
                        <Input id="peekPassword" name="peekPassword" type="password" placeholder="Leave blank to keep current" className="col-span-3" autoComplete="new-password" />
                        <p className="text-xs text-muted-foreground">{passwordPolicyText}</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="editPassword">New Edit Password</Label>
                        <Input id="editPassword" name="editPassword" type="password" placeholder="Leave blank to keep current" className="col-span-3" autoComplete="new-password" />
                        <p className="text-xs text-muted-foreground">{passwordPolicyText}</p>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                           <Button type="button" variant="secondary">Cancel</Button>
                        </DialogClose>
                        <Button type="submit">Save Changes</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
        
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm"><Trash2 className="mr-1 h-3 w-3" /> Delete</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the <span className="font-semibold">{icu.name}</span> ICU.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
