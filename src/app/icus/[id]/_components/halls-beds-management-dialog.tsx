
'use client';

import React, { useState, useEffect, useCallback, useRef, ReactNode, useLayoutEffect, memo } from 'react';
import type { ICU, Hall, Bed } from '@/lib/types';
import { getICUById, manageHallsAndBeds, updateICU } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Edit, Save, X, Bed as BedIcon, ArrowUp, ArrowDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';

const ManagementContent = memo(({
    icu, 
    onAddHall, 
    onReorderHall, 
    onRenameHall, 
    onDischargeAll,
    onDeleteHall,
    onAddBed,
    onRenameBed,
    onUpdateBedStatus,
    onDeleteBed,
    onSettingsUpdate
}: {
    icu: ICU,
    onAddHall: (name: string) => Promise<any>,
    onReorderHall: (hallId: string, direction: 'up' | 'down') => void,
    onRenameHall: (hallId: string, newName: string) => Promise<any>,
    onDischargeAll: (hall: Hall) => void,
    onDeleteHall: (hall: Hall) => void,
    onAddBed: (hallId: string) => void,
    onRenameBed: (hallId: string, bedId: string, newName: string) => void,
    onUpdateBedStatus: (hallId: string, bedId: string, status: Bed['status']) => void,
    onDeleteBed: (hallId: string, bedId: string) => void,
    onSettingsUpdate: (formData: FormData) => Promise<void>
}) => {
    const [editingBedId, setEditingBedId] = useState<string | null>(null);
    const [editingBedName, setEditingBedName] = useState('');
    const formRef = useRef<HTMLFormElement>(null);
    
    if (!icu) {
        return <div className="flex justify-center items-center h-64"><p>Loading ICU data...</p></div>;
    }

    const maxBeds = icu.halls ? Math.max(...icu.halls.map(h => h.beds.length), 0) : 0;
    
    return (
     <div className="space-y-4">
        <div className="space-y-4">
            <h3 className="font-semibold text-lg">Halls &amp; Beds</h3>
             <AddHallDialog onAddHall={onAddHall} />

            <div className="border rounded-lg overflow-x-auto" style={{ scrollbarGutter: 'stable both-edges' }}>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[200px] p-2">Hall</TableHead>
                            {Array.from({ length: maxBeds + 1 }).map((_, i) => (
                                <TableHead key={i} className="min-w-[180px] text-center p-2">Bed {i + 1}</TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {icu.halls?.map((hall, index) => (
                            <TableRow key={hall.id}>
                                <TableCell className="font-medium align-top p-2">
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center gap-1 font-semibold text-base">{hall.name}</div>
                                        <div className="flex items-center gap-1">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                         <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onReorderHall(hall.id, 'up')} disabled={index === 0}>
                                                            <ArrowUp className="h-4 w-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent><p>Move Up</p></TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onReorderHall(hall.id, 'down')} disabled={index === (icu?.halls?.length ?? 0) - 1}>
                                                            <ArrowDown className="h-4 w-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent><p>Move Down</p></TooltipContent>
                                                </Tooltip>
                                                <RenameHallDialog hall={hall} onRenameHall={onRenameHall}>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button size="icon" variant="ghost" className="h-7 w-7">
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent><p>Rename Hall</p></TooltipContent>
                                                    </Tooltip>
                                                </RenameHallDialog>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button size="icon" variant="ghost" className="h-7 w-7">
                                                                    <BedIcon className="h-4 w-4" />
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent><p>Discharge All</p></TooltipContent>
                                                        </Tooltip>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will discharge all patients from beds in <strong>{hall.name}</strong>. This action cannot be undone.
                                                        </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onDischargeAll(hall)}>
                                                            Discharge All
                                                        </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                          <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive">
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                             </TooltipTrigger>
                                                            <TooltipContent><p>Delete Hall</p></TooltipContent>
                                                        </Tooltip>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This action cannot be undone. This will permanently delete the <strong>{hall.name}</strong> hall and all its beds.
                                                        </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onDeleteHall(hall)}>Delete</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </TooltipProvider>
                                        </div>
                                    </div>
                                </TableCell>
                                {Array.from({ length: maxBeds + 1 }).map((_, i) => (
                                    <TableCell key={`${hall.id}-bed-${i}`} className="p-2 align-top">
                                        {i < hall.beds.length ? (
                                            <BedCard 
                                                bed={hall.beds[i]} 
                                                hallId={hall.id}
                                                editingBedId={editingBedId}
                                                setEditingBedId={setEditingBedId}
                                                editingBedName={editingBedName}
                                                setEditingBedName={setEditingBedName}
                                                onRenameBed={async () => {
                                                    await onRenameBed(hall.id, hall.beds[i].id, editingBedName);
                                                    setEditingBedId(null);
                                                    setEditingBedName('');
                                                }}
                                                onUpdateBedStatus={onUpdateBedStatus}
                                                onDeleteBed={(e, bedId) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    onDeleteBed(hall.id, bedId);
                                                }}
                                            />
                                        ) : i === hall.beds.length ? (
                                             <Button variant="outline" className="w-full h-full min-h-[120px]" onClick={(e) => {
                                                e.preventDefault();
                                                onAddBed(hall.id);
                                             }}>
                                                <Plus className="mr-2 h-4 w-4"/> Add Bed
                                            </Button>
                                        ) : null}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <div className="space-y-4 pt-4 border-t">
                <h3 className="font-semibold text-lg">Settings</h3>
                <form ref={formRef} onSubmit={(e) => { e.preventDefault(); onSettingsUpdate(new FormData(e.currentTarget)); }} className="space-y-4">
                     <input type="hidden" name="id" value={icu.id} />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-end">
                        <div className="space-y-2">
                            <Label htmlFor="supervisorPassword">Supervisor Password</Label>
                            <Input id="supervisorPassword" name="supervisorPassword" type="password" placeholder="Leave blank to keep current" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="peekPassword">Peek Password (View-only)</Label>
                            <Input id="peekPassword" name="peekPassword" type="password" placeholder="Leave blank to keep current" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="editPassword">Edit Password (Full access)</Label>
                            <Input id="editPassword" name="editPassword" type="password" placeholder="Leave blank to keep current" />
                        </div>
                        <div className="space-y-2">
                            <Label>Bilirubin &amp; Creatinine Unit</Label>
                            <div className="flex items-center space-x-2 h-10">
                                <span>mg/dL</span>
                                <Switch
                                    name="units"
                                    checked={icu.units === 'µmol/L'}
                                    onCheckedChange={(checked) => {
                                        const formData = new FormData();
                                        formData.append('id', icu.id);
                                        formData.append('units', checked ? 'µmol/L' : 'mg/dL');
                                        onSettingsUpdate(formData);
                                    }}
                                />
                                <span>µmol/L</span>
                            </div>
                        </div>
                        <div className="flex justify-end col-span-full">
                            <Button type="submit">Save Settings</Button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    </div>
  )
});
ManagementContent.displayName = 'ManagementContent';


export function HallsBedsManagementDialog({ icuId, open, onOpenChange, onManagementClose, token }: { icuId: string, open: boolean, onOpenChange: (open: boolean) => void, onManagementClose: () => void, token: string }) {
  const [icu, setIcu] = useState<ICU | null>(null);
  const { toast } = useToast();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const fetchICU = useCallback(async () => {
    try {
      const { icu: fetchedIcu, error } = await getICUById(icuId, token);
      if (error) {
          toast({ title: 'Error', description: error, variant: 'destructive' });
          setIcu(null);
      } else {
        setIcu(fetchedIcu || null);
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to fetch ICU data.', variant: 'destructive' });
    }
  }, [icuId, toast, token]);

  useEffect(() => {
    if (open) {
      fetchICU();
    }
  }, [open, fetchICU]);
  
  useLayoutEffect(() => {
      if(scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = scrollTop;
      }
  }, [icu, scrollTop]);

  const handleOptimisticUpdate = (updateFn: (currentIcu: ICU) => ICU) => {
    if (scrollContainerRef.current) {
        setScrollTop(scrollContainerRef.current.scrollTop);
    }
    setIcu(prevIcu => prevIcu ? updateFn(JSON.parse(JSON.stringify(prevIcu))) : null);
  };

  const handleAction = async (action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'discharge-all-beds-in-hall' | 'reorder-halls', payload: any) => {
    const originalIcu = icu;
    
    // Optimistic UI updates are handled before calling this function
    const result = await manageHallsAndBeds(icuId, action, payload, token);
    
    if (result.success) {
      const { icu: fetchedIcu } = await getICUById(icuId, token);
      if (fetchedIcu) {
          setIcu(fetchedIcu);
      }
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
      // Revert on error
      if (originalIcu) setIcu(originalIcu);
    }

    return result;
  };

  const handleAddHall = async (name: string) => {
    const tempId = `temp-hall-${Date.now()}`;
    handleOptimisticUpdate(currentIcu => {
      currentIcu.halls?.push({ id: tempId, name, beds: [] });
      return currentIcu;
    });
    return handleAction('add-hall', { name });
  };
  
  const handleRenameHall = async (hallId: string, newName: string) => {
     handleOptimisticUpdate(currentIcu => {
      const hall = currentIcu.halls?.find(h => h.id === hallId);
      if (hall) hall.name = newName;
      return currentIcu;
    });
    return handleAction('rename-hall', { hallId, newName });
  }

  const handleRenameBed = async (hallId: string, bedId: string, newName: string) => {
    if (newName.trim()) {
      handleOptimisticUpdate(currentIcu => {
        const hall = currentIcu.halls?.find(h => h.id === hallId);
        const bed = hall?.beds.find(b => b.id === bedId);
        if (bed) bed.name = newName.trim();
        return currentIcu;
      });
      await handleAction('rename-bed', { hallId, bedId, newName: newName.trim() });
    }
  }

  const handleUpdateBedStatus = (hallId: string, bedId: string, status: Bed['status']) => {
    handleOptimisticUpdate(currentIcu => {
        const hall = currentIcu.halls?.find(h => h.id === hallId);
        const bed = hall?.beds.find(b => b.id === bedId);
        if (bed) bed.status = status;
        return currentIcu;
      });
    handleAction('update-bed-status', { hallId, bedId, status });
  }

  const handleReorderHall = (hallId: string, direction: 'up' | 'down') => {
    if (!icu || !icu.halls) return;
    const originalHalls = [...icu.halls];
    const hallIndex = originalHalls.findIndex(h => h.id === hallId);
    if ((direction === 'up' && hallIndex === 0) || (direction === 'down' && hallIndex === originalHalls.length - 1)) {
        return;
    }
    
    const reorderedHalls = [...originalHalls];
    const [movedHall] = reorderedHalls.splice(hallIndex, 1);
    const newIndex = direction === 'up' ? hallIndex - 1 : hallIndex + 1;
    reorderedHalls.splice(newIndex, 0, movedHall);
    
    const hallIds = reorderedHalls.map(h => h.id);
    
    handleOptimisticUpdate(currentIcu => {
        currentIcu.halls = reorderedHalls;
        return currentIcu;
    });

    manageHallsAndBeds(icuId, 'reorder-halls', { hallIds }, token)
        .then(result => {
            if (!result.success) {
                toast({ title: 'Error', description: result.error, variant: 'destructive' });
                setIcu(prevIcu => prevIcu ? { ...prevIcu, halls: originalHalls } : null);
            } else {
               getICUById(icuId, token).then(({ icu: fetchedIcu }) => {
                 if (fetchedIcu) {
                    setIcu(fetchedIcu);
                 }
               });
            }
        });
  };
  
    const handleSettingsUpdate = async (formData: FormData) => {
        const result = await updateICU(formData);
        if (result.success) {
            toast({ title: "Success", description: "Settings updated successfully." });
            fetchICU();
        } else {
            toast({
                title: "Error",
                description: result.error,
                variant: "destructive",
            });
        }
    };
  
  return (
      <Dialog open={open} onOpenChange={(isOpen) => {
          onOpenChange(isOpen)
          if (!isOpen) onManagementClose();
      }}>
        <DialogContent className="max-w-7xl max-h-[90vh] flex flex-col">
            <DialogHeader>
                <DialogTitle>Manage Halls &amp; Beds for {icu?.name}</DialogTitle>
            </DialogHeader>
            <div ref={scrollContainerRef} className="flex-grow overflow-auto pr-6 -mr-6">
              {icu ? (
                <ManagementContent
                  icu={icu}
                  onAddHall={handleAddHall}
                  onReorderHall={handleReorderHall}
                  onRenameHall={handleRenameHall}
                  onDischargeAll={(hall) => {
                      handleOptimisticUpdate(currentIcu => {
                          const hallToUpdate = currentIcu.halls?.find(h => h.id === hall.id);
                          if(hallToUpdate) {
                              hallToUpdate.beds.forEach(b => b.patient = undefined);
                          }
                          return currentIcu;
                      });
                      handleAction('discharge-all-beds-in-hall', { hallId: hall.id });
                  }}
                  onDeleteHall={(hall) => {
                      handleOptimisticUpdate(currentIcu => {
                        currentIcu.halls = currentIcu.halls?.filter(h => h.id !== hall.id);
                        return currentIcu;
                      });
                      handleAction('delete-hall', { hallId: hall.id });
                  }}
                  onAddBed={(hallId) => {
                      const tempBedId = `temp-bed-${Date.now()}`;
                      handleOptimisticUpdate(currentIcu => {
                          const hallToUpdate = currentIcu.halls?.find(h => h.id === hallId);
                          if(hallToUpdate) hallToUpdate.beds.push({ id: tempBedId, name: `${hallToUpdate.beds.length + 1}`, status: null });
                          return currentIcu;
                      });
                      handleAction('add-bed', { hallId: hallId });
                  }}
                  onRenameBed={handleRenameBed}
                  onUpdateBedStatus={handleUpdateBedStatus}
                  onDeleteBed={(hallId, bedId) => {
                      handleOptimisticUpdate(currentIcu => {
                        const hallToUpdate = currentIcu.halls?.find(h => h.id === hallId);
                        if (hallToUpdate) {
                          hallToUpdate.beds = hallToUpdate.beds.filter(b => b.id !== bedId);
                        }
                        return currentIcu;
                      });
                      handleAction('delete-bed', { hallId: hallId, bedId });
                  }}
                  onSettingsUpdate={handleSettingsUpdate}
                />
              ) : (
                <div className="flex justify-center items-center h-full"><p>Loading...</p></div>
              )}
            </div>
            <DialogFooter className="mt-auto pt-4 border-t">
                <DialogClose asChild>
                    <Button type="button" variant="secondary">Close</Button>
                </DialogClose>
            </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}

const AddHallDialog = ({ onAddHall }: { onAddHall: (name: string) => Promise<any> }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [newHallName, setNewHallName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newHallName.trim()) return;
        setIsSubmitting(true);
        const result = await onAddHall(newHallName.trim());
        setIsSubmitting(false);
        if (result.success) {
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

const RenameHallDialog = ({ hall, onRenameHall, children }: { hall: Hall, onRenameHall: (hallId: string, newName: string) => Promise<any>, children: ReactNode }) => {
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
        e.stopPropagation();
        if (!editingHallName.trim()) return;
        setIsSubmitting(true);
        const result = await onRenameHall(hall.id, editingHallName.trim());
        setIsSubmitting(false);
        if (result.success) {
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

const BedCard = ({ bed, hallId, editingBedId, setEditingBedId, editingBedName, setEditingBedName, onRenameBed, onUpdateBedStatus, onDeleteBed }: {
    bed: Bed,
    hallId: string,
    editingBedId: string | null,
    setEditingBedId: (id: string | null) => void,
    editingBedName: string,
    setEditingBedName: (name: string) => void,
    onRenameBed: () => void,
    onUpdateBedStatus: (hallId: string, bedId: string, status: Bed['status']) => void,
    onDeleteBed: (event: React.MouseEvent, bedId: string) => void
}) => {
    const handleSaveRename = (e: React.MouseEvent<HTMLButtonElement> | React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        e.stopPropagation();
        onRenameBed();
    };

    const handleCancelRename = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setEditingBedId(null);
    };
    
    return (
         <div className="border p-2 rounded-lg flex flex-col justify-between gap-2 min-h-[120px]">
            <div className="flex justify-between items-start gap-2">
                {editingBedId === bed.id ? (
                    <form onSubmit={handleSaveRename} className="flex items-center gap-1 flex-grow">
                        <Input autoFocus value={editingBedName} onChange={e => setEditingBedName(e.target.value)} className="h-8"/>
                        <Button size="icon" className="h-8 w-8" type="submit"><Save className="h-4 w-4"/></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" type="button" onClick={handleCancelRename}><X className="h-4 w-4"/></Button>
                    </form>
                ) : (
                    <div className="flex items-center gap-1">
                        <p className="font-semibold text-sm">{bed.name || `Bed ${bed.id}`}</p>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingBedId(bed.id); setEditingBedName(bed.name || '');}}>
                            <Edit className="h-4 w-4" />
                        </Button>
                    </div>
                )}
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={(e) => e.stopPropagation()}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete <strong>{bed.name || `Bed ${bed.id}`}</strong>.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={(e) => e.stopPropagation()}>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={(e) => onDeleteBed(e, bed.id)}>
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
                onValueChange={(value) => onUpdateBedStatus(hallId, bed.id, value === 'None' ? null : value as Bed['status'])}
                >
                    <SelectTrigger id={`status-${bed.id}`} className="h-8">
                        <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="None">None</SelectItem>
                        <SelectItem value="Isolation">Isolation</SelectItem>
                        <SelectItem value="CPR">CPR</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>
    )
}

    
