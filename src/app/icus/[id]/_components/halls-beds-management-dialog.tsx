
'use client';

import React, { useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import type { ICU, Hall, Bed } from '@/lib/types';
import { getICUById, manageHallsAndBeds, updateICU, authenticateSupervisor } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Plus, Trash2, Edit, Save, X, Bed as BedIcon, ArrowUp, ArrowDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

function AddHallDialog({ onAddHall }: { onAddHall: (name: string) => Promise<boolean> }) {
    const [isOpen, setIsOpen] = useState(false);
    const [newHallName, setNewHallName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newHallName.trim()) return;
        setIsSubmitting(true);
        const success = await onAddHall(newHallName.trim());
        setIsSubmitting(false);
        if (success) {
            setNewHallName('');
            setIsOpen(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button><Plus className="mr-2 h-4 w-4"/> Add Hall</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add New Hall</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="py-4">
                        <Label htmlFor="new-hall-name">Hall Name</Label>
                        <Input
                            id="new-hall-name"
                            value={newHallName}
                            onChange={(e) => setNewHallName(e.target.value)}
                            placeholder="Enter hall name"
                            autoFocus
                        />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={isSubmitting}>Cancel</Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitting || !newHallName.trim()}>
                            {isSubmitting ? 'Adding...' : 'Add Hall'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function RenameHallDialog({ hall, onRenameHall, children }: { hall: Hall, onRenameHall: (hallId: string, newName: string) => Promise<boolean>, children: ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const [editingHallName, setEditingHallName] = useState(hall.name);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            setEditingHallName(hall.name);
            setTimeout(() => {
                inputRef.current?.focus();
                inputRef.current?.select();
            }, 100);
        }
    }, [isOpen, hall.name]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingHallName.trim()) return;
        setIsSubmitting(true);
        const success = await onRenameHall(hall.id, editingHallName.trim());
        setIsSubmitting(false);
        if (success) {
            setIsOpen(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Rename Hall</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="py-4">
                        <Label htmlFor="rename-hall-name">Hall Name</Label>
                        <Input
                            id="rename-hall-name"
                            ref={inputRef}
                            value={editingHallName}
                            onChange={(e) => setEditingHallName(e.target.value)}
                            placeholder="Enter hall name"
                        />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                           <Button type="button" variant="outline" disabled={isSubmitting}>Cancel</Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitting || !editingHallName.trim()}>
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function SupervisorAuthDialog({ icuId, onAuthenticated, children }: { icuId: string, onAuthenticated: (authenticated: boolean) => void, children: React.ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);
        
        const result = await authenticateSupervisor(icuId, password);
        if (result.success) {
            onAuthenticated(true);
            setIsOpen(false);
        } else {
            setError(result.error || 'Invalid password');
            onAuthenticated(false);
        }
        setIsSubmitting(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if(!open) { setPassword(''); setError('')} }}>
            <DialogTrigger asChild onClick={(e) => e.stopPropagation()}>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Supervisor Authentication</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAuth}>
                    <div className="py-4 space-y-2">
                        <Label htmlFor="supervisor-password">Supervisor Password</Label>
                        <Input
                            id="supervisor-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoFocus
                        />
                         {error && <p className="text-sm text-destructive">{error}</p>}
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit" disabled={isSubmitting || !password}>
                            {isSubmitting ? 'Authenticating...' : 'Authenticate'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export function HallsBedsManagementDialog({ icuId, onManagementClose, children }: { icuId: string, onManagementClose: () => void, children: React.ReactNode }) {
  const [icu, setIcu] = useState<ICU | null>(null);
  const [editingBedId, setEditingBedId] = useState<string | null>(null);
  const [editingBedName, setEditingBedName] = useState('');
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [isManagementDialogOpen, setIsManagementDialogOpen] = useState(false);
  const [initialDataLoading, setInitialDataLoading] = useState(true);
  
  const fetchICU = useCallback(async (showToast = false) => {
    try {
      const { icu: fetchedIcu, error } = await getICUById(icuId);
      if (error) {
          toast({ title: 'Error', description: error, variant: 'destructive' });
          setIcu(null);
      } else {
        setIcu(fetchedIcu || null);
        if (showToast) {
            toast({ title: 'Success', description: 'Data refreshed.' });
        }
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to fetch ICU data.', variant: 'destructive' });
    } finally {
        if(initialDataLoading) setInitialDataLoading(false);
    }
  }, [icuId, toast, initialDataLoading]);

  useEffect(() => {
    if (isManagementDialogOpen) {
      setInitialDataLoading(true);
      fetchICU();
    }
  }, [isManagementDialogOpen]);

  const defaultActiveHalls = (icu?.halls && icu.halls.length > 0) ? icu.halls.map(hall => hall.id) : [];

  const handleAction = async (action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'discharge-all-beds-in-hall' | 'reorder-halls', payload: any): Promise<boolean> => {
    
    setIcu(prevIcu => {
        if (!prevIcu) return null;
        let newIcu = JSON.parse(JSON.stringify(prevIcu)); // Deep clone
        switch (action) {
            case 'add-hall':
                newIcu.halls.push({ id: `temp-hall-${Date.now()}`, name: payload.name, beds: [] });
                break;
            case 'delete-hall':
                newIcu.halls = newIcu.halls.filter((h: Hall) => h.id !== payload.hallId);
                break;
            case 'rename-hall':
                const hallToRename = newIcu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallToRename) hallToRename.name = payload.newName;
                break;
            case 'add-bed':
                const hallForNewBed = newIcu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallForNewBed) {
                    const newBedName = `${hallForNewBed.name}-${hallForNewBed.beds.length + 1}`;
                    hallForNewBed.beds.push({ id: `temp-bed-${Date.now()}`, name: newBedName, status: null });
                }
                break;
            case 'delete-bed':
                const hallForBedDeletion = newIcu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallForBedDeletion) {
                    hallForBedDeletion.beds = hallForBedDeletion.beds.filter((b: Bed) => b.id !== payload.bedId);
                }
                break;
            case 'rename-bed':
                const hallToFind = newIcu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallToFind) {
                    const bedToRename = hallToFind.beds.find((b: Bed) => b.id === payload.bedId);
                    if (bedToRename) bedToRename.name = payload.newName;
                }
                break;
            case 'update-bed-status':
                const hallForBedStatus = newIcu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallForBedStatus) {
                    const bedToUpdate = hallForBedStatus.beds.find((b: Bed) => b.id === payload.bedId);
                    if (bedToUpdate) bedToUpdate.status = payload.status;
                }
                break;
            case 'discharge-all-beds-in-hall':
                const hallToDischarge = newIcu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallToDischarge) {
                    hallToDischarge.beds.forEach((b: Bed) => {
                        b.patient = undefined;
                        b.isBooked = false;
                        b.isUnavailable = false;
                    });
                }
                break;
            case 'reorder-halls':
                const hallIndex = newIcu.halls.findIndex((h: Hall) => h.id === payload.hallId);
                if (hallIndex > -1) {
                    const [movedHall] = newIcu.halls.splice(hallIndex, 1);
                    const newIndex = payload.direction === 'up' ? hallIndex - 1 : hallIndex + 1;
                    newIcu.halls.splice(newIndex, 0, movedHall);
                }
                break;
        }
        return newIcu;
    });
    
    const result = await manageHallsAndBeds(icuId, action, payload);
    
    if (result.success) {
      if (['add-hall', 'delete-hall', 'add-bed', 'delete-bed', 'reorder-halls', 'discharge-all-beds-in-hall'].includes(action)) {
          await fetchICU(); 
      }
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
      await fetchICU();
    }

    return result.success;
  };

  const handleAddHall = async (name: string) => {
    return handleAction('add-hall', { name });
  };
  
  const handleRenameHall = async (hallId: string, newName: string) => {
    return handleAction('rename-hall', { hallId, newName });
  }

  const handleRenameBed = async (hallId: string, bedId: string) => {
    if (editingBedName.trim()) {
      const success = await handleAction('rename-bed', { hallId, bedId, newName: editingBedName.trim() });
      if (success) {
          setEditingBedId(null);
          setEditingBedName('');
      }
    }
  }

  const handleUpdateBedStatus = (hallId: string, bedId: string, status: Bed['status']) => {
    handleAction('update-bed-status', { hallId, bedId, status });
  }

  const handleReorderHall = (hallId: string, direction: 'up' | 'down') => {
    if (!icu || !icu.halls) return;
    const originalHalls = icu.halls;
    const hallIndex = originalHalls.findIndex(h => h.id === hallId);
    if ((direction === 'up' && hallIndex === 0) || (direction === 'down' && hallIndex === originalHalls.length - 1)) {
        return;
    }
    
    const reorderedHalls = [...originalHalls];
    const [movedHall] = reorderedHalls.splice(hallIndex, 1);
    const newIndex = direction === 'up' ? hallIndex - 1 : hallIndex + 1;
    reorderedHalls.splice(newIndex, 0, movedHall);
    
    const hallIds = reorderedHalls.map(h => h.id);
    
    setIcu(prevIcu => prevIcu ? { ...prevIcu, halls: reorderedHalls } : null);

    manageHallsAndBeds(icuId, 'reorder-halls', { hallIds })
        .then(result => {
            if (!result.success) {
                toast({ title: 'Error', description: result.error, variant: 'destructive' });
                setIcu(prevIcu => prevIcu ? { ...prevIcu, halls: originalHalls } : null);
            } else {
               fetchICU();
            }
        });
  };

  const handlePasswordUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = await updateICU(formData);
    if (result.success) {
        toast({ title: "Success", description: "Password updated successfully." });
        formRef.current?.reset();
    } else {
        toast({
            title: "Error",
            description: result.error,
            variant: "destructive",
        });
    }
  }
  
  const ManagementContent = () => {
    if (initialDataLoading || !icu) {
        return <div className="flex justify-center items-center h-64"><p>Loading...</p></div>;
    }
    return (
     <div className="space-y-4">
        <div className="space-y-4">
            <h3 className="font-semibold text-lg">Halls</h3>
            <AddHallDialog onAddHall={handleAddHall} />

            <Accordion type="multiple" defaultValue={defaultActiveHalls} className="w-full" key={icu?.halls?.map(h => h.id).join(',')}>
                {icu.halls?.map((hall, index) => (
                    <AccordionItem value={hall.id} key={hall.id}>
                        <div className="flex justify-between items-center p-2 border-b">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline flex-grow p-2">
                                <span>{hall.name}</span>
                            </AccordionTrigger>
                            <div className="flex items-center gap-1 ml-auto">
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); handleReorderHall(hall.id, 'up'); }} disabled={index === 0}>
                                    <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); handleReorderHall(hall.id, 'down'); }} disabled={index === (icu?.halls?.length ?? 0) - 1}>
                                    <ArrowDown className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); }}>
                                            <BedIcon className="h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This will discharge all patients from beds in <strong>{hall.name}</strong>. This action cannot be undone.
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleAction('discharge-all-beds-in-hall', { hallId: hall.id })}>
                                            Discharge All
                                        </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                                <RenameHallDialog hall={hall} onRenameHall={handleRenameHall}>
                                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); }}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                </RenameHallDialog>
                                 <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button size="icon" variant="destructive" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); }}>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This action cannot be undone. This will permanently delete the <strong>{hall.name}</strong> hall and all its beds.
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleAction('delete-hall', { hallId: hall.id })}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </div>
                        <AccordionContent className="space-y-2 p-2">
                            <h4 className="font-semibold text-sm">Beds</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                                {hall.beds.map((bed) => (
                                    <div key={bed.id} className="border p-2 rounded-lg flex flex-col justify-between gap-2">
                                        <div className="flex justify-between items-start gap-2">
                                            {editingBedId === bed.id ? (
                                                <div className="flex items-center gap-1 flex-grow">
                                                    <Input autoFocus value={editingBedName} onChange={e => setEditingBedName(e.target.value)} className="h-8"/>
                                                    <Button size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); handleRenameBed(hall.id, bed.id)}}><Save className="h-4 w-4"/></Button>
                                                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEditingBedId(null)}}><X className="h-4 w-4"/></Button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1">
                                                    <p className="font-semibold text-sm">{bed.name || `Bed ${bed.id}`}</p>
                                                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEditingBedId(bed.id); setEditingBedName(bed.name || '');}}>
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            )}
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="icon" variant="destructive" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); }}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This action cannot be undone. This will permanently delete <strong>{bed.name || `Bed ${bed.id}`}</strong>.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleAction('delete-bed', { hallId: hall.id, bedId: bed.id })}>
                                                            Delete
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor={`status-${bed.id}`} className="text-xs">Status</Label>
                                            <Select
                                            value={bed.status || 'None'}
                                            onValueChange={(value) => handleUpdateBedStatus(hall.id, bed.id, value === 'None' ? null : value as Bed['status'])}
                                            >
                                                <SelectTrigger id={`status-${bed.id}`} className="h-8">
                                                    <SelectValue placeholder="Select status" />
                                                </SelectTrigger>
                                                <SelectContent onClick={(e) => e.stopPropagation()}>
                                                    <SelectItem value="None">None</SelectItem>
                                                    <SelectItem value="Isolation">Isolation</SelectItem>
                                                    <SelectItem value="CPR">CPR</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                ))}
                                <Button variant="outline" className="h-full min-h-[100px]" onClick={(e) => { e.stopPropagation(); handleAction('add-bed', { hallId: hall.id }); }}>
                                    <Plus className="mr-2 h-4 w-4"/> Add Bed
                                </Button>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
            <div className="space-y-4 pt-4 border-t">
                <h3 className="font-semibold text-lg">Settings</h3>
                <form ref={formRef} onSubmit={handlePasswordUpdate} className="space-y-2 max-w-sm">
                    <input type="hidden" name="id" value={icuId} />
                    <Label htmlFor="supervisorPassword">Supervisor Password</Label>
                    <div className="flex gap-2">
                    <Input id="supervisorPassword" name="supervisorPassword" type="password" placeholder="New supervisor password" />
                    <Button type="submit">Save Password</Button>
                    </div>
                </form>
            </div>
        </div>
    </div>
  )};
  

  return (
    <>
      <SupervisorAuthDialog icuId={icuId} onAuthenticated={(auth) => { if(auth) setIsManagementDialogOpen(true)}}>
        {children}
      </SupervisorAuthDialog>
      
      <Dialog open={isManagementDialogOpen} onOpenChange={(open) => {
          setIsManagementDialogOpen(open)
          if (!open) onManagementClose();
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            
            <>
                <DialogHeader>
                    <DialogTitle>Manage Halls &amp; Beds for {icu?.name}</DialogTitle>
                </DialogHeader>
                <ManagementContent />
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="secondary">Close</Button>
                        </DialogClose>
                    </DialogFooter>
            </>
           
        </DialogContent>
      </Dialog>
    </>
  );
}

