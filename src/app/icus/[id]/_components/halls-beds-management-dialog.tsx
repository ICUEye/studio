
'use client';

import React, { useState, useEffect, useCallback, useRef, ReactNode, useLayoutEffect, memo } from 'react';
import type { ICU, Hall, Bed } from '@/lib/types';
import { getICUById, manageHallsAndBeds, updateICU } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Edit, Save, X, Bed as BedIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';


const ManagementContent = memo(({
    icu, 
    onAddHall, 
    onRenameHall, 
    onDischargeAll,
    onDeleteHall,
    onAddBed,
    onRenameBed,
    onUpdateBedStatus,
    onDeleteBed,
    onSettingsUpdate,
    activeTab,
    setActiveTab
}: {
    icu: ICU,
    onAddHall: (name: string) => Promise<any>,
    onRenameHall: (hallId: string, newName: string) => Promise<any>,
    onDischargeAll: (hall: Hall) => void,
    onDeleteHall: (hall: Hall) => void,
    onAddBed: (hallId: string) => void,
    onRenameBed: (hallId: string, bedId: string, newName: string) => void,
    onUpdateBedStatus: (hallId: string, bedId: string, status: Bed['status']) => void,
    onDeleteBed: (hallId: string, bedId: string) => void,
    onSettingsUpdate: (formData: FormData) => Promise<void>,
    activeTab: string,
    setActiveTab: (tab: string) => void
}) => {
    const [editingBedId, setEditingBedId] = useState<string | null>(null);
    const [editingBedName, setEditingBedName] = useState('');
    const formRef = useRef<HTMLFormElement>(null);
    
    if (!icu) {
        return <div className="flex justify-center items-center h-64"><p>Loading ICU data...</p></div>;
    }
    
    return (
     <div className="space-y-4">
       <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="flex items-center gap-4 mb-4">
                <TabsList className="flex-wrap h-auto">
                    {icu.halls?.map((hall) => (
                        <TabsTrigger key={hall.id} value={hall.id}>{hall.name}</TabsTrigger>
                    ))}
                    <TabsTrigger value="settings">System Settings</TabsTrigger>
                </TabsList>
                <AddHallDialog onAddHall={onAddHall} />
            </div>

            {icu.halls?.map((hall) => (
                <TabsContent key={hall.id} value={hall.id} className="mt-0">
                    <Card>
                        <CardHeader className="flex-row items-center justify-between">
                             <CardTitle>{hall.name}</CardTitle>
                             <div className="flex items-center gap-1">
                                <RenameHallDialog hall={hall} onRenameHall={onRenameHall} />
                                <AlertDialog>
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="icon" variant="ghost" className="h-8 w-8">
                                                        <BedIcon className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                            </TooltipTrigger>
                                            <TooltipContent><p>Discharge All</p></TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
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
                                     <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                            </TooltipTrigger>
                                            <TooltipContent><p>Delete Hall</p></TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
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
                            </div>
                        </CardHeader>
                        <CardContent>
                             <div className={cn("grid gap-2 grid-cols-[repeat(auto-fill,minmax(200px,1fr))] p-2 bg-muted/50 rounded-md")}>
                                {hall.beds.map((bed) => (
                                     <BedCard 
                                        key={bed.id}
                                        bed={bed} 
                                        hallId={hall.id}
                                        editingBedId={editingBedId}
                                        setEditingBedId={setEditingBedId}
                                        editingBedName={editingBedName}
                                        setEditingBedName={setEditingBedName}
                                        onRenameBed={async () => {
                                            await onRenameBed(hall.id, bed.id, editingBedName);
                                            setEditingBedId(null);
                                            setEditingBedName('');
                                        }}
                                        onUpdateBedStatus={onUpdateBedStatus}
                                        onDeleteBed={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            onDeleteBed(hall.id, bed.id);
                                        }}
                                    />
                                ))}
                                <Button variant="outline" className="w-full h-full min-h-[120px] bg-background" onClick={(e) => {
                                    e.preventDefault();
                                    onAddBed(hall.id);
                                    }}>
                                    <Plus className="mr-2 h-4 w-4"/> Add Bed
                                </Button>
                           </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            ))}

            <TabsContent value="settings" className="mt-0">
                <Card>
                    <CardHeader>
                        <CardTitle>System Settings</CardTitle>
                    </CardHeader>
                     <CardContent>
                         <form ref={formRef} onSubmit={(e) => { e.preventDefault(); onSettingsUpdate(new FormData(e.currentTarget)); }} className="space-y-4">
                            <input type="hidden" name="id" value={icu.id} />
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-end">
                                <div className="space-y-2">
                                    <Label htmlFor="supervisorPassword">Supervisor Password</Label>
                                    <Input id="supervisorPassword" name="supervisorPassword" type="password" placeholder="Leave blank to keep current" autoComplete="new-password" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="peekPassword">Peek Password (View-only)</Label>
                                    <Input id="peekPassword" name="peekPassword" type="password" placeholder="Leave blank to keep current" autoComplete="new-password" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="editPassword">Edit Password (Full access)</Label>
                                    <Input id="editPassword" name="editPassword" type="password" placeholder="Leave blank to keep current" autoComplete="new-password" />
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
                            </div>
                            <div className="flex justify-end col-span-full pt-4">
                                <Button type="submit">Save Settings</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </TabsContent>
       </Tabs>
    </div>
  )
});
ManagementContent.displayName = 'ManagementContent';


export function HallsBedsManagementDialog({ icuId, open, onOpenChange, onManagementClose }: { icuId: string, open: boolean, onOpenChange: (open: boolean) => void, onManagementClose: () => void }) {
  const [icu, setIcu] = useState<ICU | null>(null);
  const { toast } = useToast();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [activeTab, setActiveTab] = useState('');

  const fetchICU = useCallback(async () => {
    try {
      const { icu: fetchedIcu, error } = await getICUById(icuId);
      if (error) {
          toast({ title: 'Error', description: error, variant: 'destructive' });
          setIcu(null);
      } else {
        setIcu(fetchedIcu || null);
        if (fetchedIcu?.halls?.length) {
            if(!activeTab || !fetchedIcu.halls.find(h => h.id === activeTab)) {
                setActiveTab(fetchedIcu.halls[0].id);
            }
        } else {
            setActiveTab('settings');
        }
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to fetch ICU data.', variant: 'destructive' });
    }
  }, [icuId, toast, activeTab]);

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

  const handleOptimisticUpdate = useCallback((updateFn: (currentIcu: ICU) => ICU | null) => {
    if (scrollContainerRef.current) {
        setScrollTop(scrollContainerRef.current.scrollTop);
    }
    setIcu(prevIcu => prevIcu ? updateFn(JSON.parse(JSON.stringify(prevIcu))) : null);
  }, []);


  const handleAction = async (action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'discharge-all-beds-in-hall', payload: any) => {
    const originalIcu = icu;
    
    const result = await manageHallsAndBeds(icuId, action, payload);
    
    if (result.success) {
      if (result.icu) {
          handleOptimisticUpdate(() => result.icu);
          if (action === 'add-hall') {
            const newHall = result.icu.halls[result.icu.halls.length - 1];
            setActiveTab(newHall.id);
          }
      } else {
          const { icu: fetchedIcu } = await getICUById(icuId);
          if (fetchedIcu) {
              setIcu(fetchedIcu);
          }
      }
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
      if (originalIcu) setIcu(originalIcu);
    }

    return result;
  };

  const handleAddHall = useCallback(async (name: string) => {
    const tempHallId = `temp-hall-${Date.now()}`;
    const tempBedId = `temp-bed-${Date.now()}`;
    handleOptimisticUpdate(currentIcu => {
        if (!currentIcu) return null;
        currentIcu.halls?.push({ 
            id: tempHallId, 
            name, 
            beds: [{ id: tempBedId, name: '1', status: null }] 
        });
        return currentIcu;
    });
    return handleAction('add-hall', { name });
  }, [handleOptimisticUpdate, icuId]);
  
  const handleRenameHall = useCallback(async (hallId: string, newName: string) => {
     handleOptimisticUpdate(currentIcu => {
      if (!currentIcu) return null;
      const hall = currentIcu.halls?.find(h => h.id === hallId);
      if (hall) hall.name = newName;
      return currentIcu;
    });
    return handleAction('rename-hall', { hallId, newName });
  }, [handleOptimisticUpdate, icuId]);

  const handleRenameBed = useCallback(async (hallId: string, bedId: string, newName: string) => {
    if (newName.trim()) {
      handleOptimisticUpdate(currentIcu => {
        if (!currentIcu) return null;
        const hall = currentIcu.halls?.find(h => h.id === hallId);
        const bed = hall?.beds.find(b => b.id === bedId);
        if (bed) bed.name = newName.trim();
        return currentIcu;
      });
      await handleAction('rename-bed', { hallId, bedId, newName: newName.trim() });
    }
  }, [handleOptimisticUpdate, icuId]);

  const handleUpdateBedStatus = useCallback((hallId: string, bedId: string, status: Bed['status']) => {
    handleOptimisticUpdate(currentIcu => {
        if (!currentIcu) return null;
        const hall = currentIcu.halls?.find(h => h.id === hallId);
        const bed = hall?.beds.find(b => b.id === bedId);
        if (bed) bed.status = status;
        return currentIcu;
      });
    handleAction('update-bed-status', { hallId, bedId, status });
  }, [handleOptimisticUpdate, icuId]);

  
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
  
    const onDischargeAll = useCallback((hall: Hall) => {
        handleOptimisticUpdate(currentIcu => {
            if (!currentIcu) return null;
            const hallToUpdate = currentIcu.halls?.find(h => h.id === hall.id);
            if(hallToUpdate) {
                hallToUpdate.beds.forEach(b => b.patient = undefined);
            }
            return currentIcu;
        });
        handleAction('discharge-all-beds-in-hall', { hallId: hall.id });
    }, [handleOptimisticUpdate, icuId]);
    
    const onDeleteHall = useCallback((hallToDelete: Hall) => {
        handleOptimisticUpdate(currentIcu => {
          if (!currentIcu) return null;
          const hallIndex = currentIcu.halls?.findIndex(h => h.id === hallToDelete.id);
          if (hallIndex === -1 || !currentIcu.halls) return currentIcu;

          currentIcu.halls = currentIcu.halls.filter(h => h.id !== hallToDelete.id);
          
          if(activeTab === hallToDelete.id) {
            if (currentIcu.halls.length > 0) {
              setActiveTab(currentIcu.halls[0].id);
            } else {
              setActiveTab('settings');
            }
          }
          return currentIcu;
        });
        handleAction('delete-hall', { hallId: hallToDelete.id });
    }, [handleOptimisticUpdate, icuId, activeTab]);

    const onAddBed = useCallback((hallId: string) => {
        const tempBedId = `temp-bed-${Date.now()}`;
        handleOptimisticUpdate(currentIcu => {
            if (!currentIcu) return null;
            const hallToUpdate = currentIcu.halls?.find(h => h.id === hallId);
            if(hallToUpdate) hallToUpdate.beds.push({ id: tempBedId, name: `${hallToUpdate.beds.length + 1}`, status: null });
            return currentIcu;
        });
        handleAction('add-bed', { hallId: hallId });
    }, [handleOptimisticUpdate, icuId]);

    const onDeleteBed = useCallback((hallId: string, bedId: string) => {
        handleOptimisticUpdate(currentIcu => {
          if (!currentIcu) return null;
          const hallToUpdate = currentIcu.halls?.find(h => h.id === hallId);
          if (hallToUpdate) {
            hallToUpdate.beds = hallToUpdate.beds.filter(b => b.id !== bedId);
          }
          return currentIcu;
        });
        handleAction('delete-bed', { hallId: hallId, bedId });
    }, [handleOptimisticUpdate, icuId]);

  return (
      <Dialog open={open} onOpenChange={(isOpen) => {
          onOpenChange(isOpen)
          if (!isOpen) onManagementClose();
      }}>
        <DialogContent className="max-w-4xl w-full max-h-[90vh] flex flex-col">
            <DialogHeader>
                <DialogTitle>Manage Halls &amp; Beds for {icu?.name}</DialogTitle>
            </DialogHeader>
            <div ref={scrollContainerRef} className="flex-grow overflow-auto pr-6 -mr-6">
              {icu ? (
                <ManagementContent
                  icu={icu}
                  onAddHall={handleAddHall}
                  onRenameHall={handleRenameHall}
                  onDischargeAll={onDischargeAll}
                  onDeleteHall={onDeleteHall}
                  onAddBed={onAddBed}
                  onRenameBed={handleRenameBed}
                  onUpdateBedStatus={handleUpdateBedStatus}
                  onDeleteBed={onDeleteBed}
                  onSettingsUpdate={handleSettingsUpdate}
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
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

const RenameHallDialog = ({ hall, onRenameHall }: { hall: Hall, onRenameHall: (hallId: string, newName: string) => Promise<any> }) => {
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
        const result = await onRenameHall(hall.id, editingHallName.trim());
        setIsSubmitting(false);
        if (result.success) {
            setIsOpen(false);
        }
    };
    
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DialogTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-8 w-8">
                            <Edit className="h-4 w-4" />
                        </Button>
                    </DialogTrigger>
                </TooltipTrigger>
                <TooltipContent><p>Rename Hall</p></TooltipContent>
            </Tooltip>
        </TooltipProvider>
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
                    <Button type="submit" disabled={isSubmitting || !editingHallName.trim() || editingHallName.trim() === hall.name}>
                        {isSubmitting ? 'Saving...' : 'Save Changes'}
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
    </Dialog>
    )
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
         <div className="border p-2 rounded-lg flex flex-col justify-between gap-2 min-h-[120px] bg-background">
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
                    <AlertDialogTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive">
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
            <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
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
