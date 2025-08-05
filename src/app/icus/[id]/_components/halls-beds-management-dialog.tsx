
'use client';

import React, { useState, useEffect, useCallback, useRef, memo } from 'react';
import type { ICU, Hall, Bed } from '@/lib/types';
import { getICUById, manageHallsAndBeds, updateICU } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Edit, Save, X, Bed as BedIcon, GripVertical } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';


const ReorderHallsTab = ({ halls, onReorder }: { halls: Hall[], onReorder: (hallIds: string[]) => Promise<any> }) => {
    const [orderedHalls, setOrderedHalls] = useState(halls);
    const [isSaving, setIsSaving] = useState(false);
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    useEffect(() => {
        setOrderedHalls(halls);
    }, [halls]);

    const handleDragStart = (index: number) => {
        dragItem.current = index;
    };

    const handleDragEnter = (index: number) => {
        dragOverItem.current = index;
    };

    const handleDragEnd = () => {
        if (dragItem.current !== null && dragOverItem.current !== null) {
            const newOrderedHalls = [...orderedHalls];
            const draggedItemContent = newOrderedHalls.splice(dragItem.current, 1)[0];
            newOrderedHalls.splice(dragOverItem.current, 0, draggedItemContent);
            setOrderedHalls(newOrderedHalls);
        }
        dragItem.current = null;
        dragOverItem.current = null;
    };
    
    const handleSaveOrder = async () => {
        setIsSaving(true);
        const hallIds = orderedHalls.map(h => h.id);
        await onReorder(hallIds);
        setIsSaving(false);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Reorder Halls</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Drag and drop the halls to change their display order.</p>
                <div className="space-y-2">
                    {orderedHalls.map((hall, index) => (
                        <div
                            key={hall.id}
                            draggable
                            onDragStart={() => handleDragStart(index)}
                            onDragEnter={() => handleDragEnter(index)}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => e.preventDefault()}
                            className="flex items-center p-2 border rounded-md bg-background cursor-grab active:cursor-grabbing"
                        >
                            <GripVertical className="h-5 w-5 mr-2 text-muted-foreground" />
                            <span>{hall.name}</span>
                        </div>
                    ))}
                </div>
                <div className="flex justify-end mt-6">
                    <Button onClick={handleSaveOrder} disabled={isSaving}>
                        {isSaving ? 'Saving...' : 'Save Order'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};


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
    onReorderHalls,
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
    onReorderHalls: (hallIds: string[]) => Promise<any>,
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
                    <TabsTrigger value="reorder">Reorder Halls</TabsTrigger>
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
            
            <TabsContent value="reorder" className="mt-0">
                <ReorderHallsTab halls={icu.halls || []} onReorder={onReorderHalls} />
            </TabsContent>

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
                                                const formData = new FormData(formRef.current || undefined);
                                                formData.set('units', checked ? 'µmol/L' : 'mg/dL');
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
            // Check if activeTab is valid, if not, set to first hall.
            // This avoids errors if a hall is deleted.
            if(!activeTab || !fetchedIcu.halls.find(h => h.id === activeTab)) {
                setActiveTab(fetchedIcu.halls[0].id);
            }
        } else {
            // If no halls, default to settings tab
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

  const handleAction = async (action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'discharge-all-beds-in-hall' | 'reorder-halls', payload: any) => {
    const result = await manageHallsAndBeds(icuId, action, payload);
    
    if (result.success) {
      if (result.icu) {
          setIcu(result.icu); // Always update with the authoritative state from server
          if (action === 'add-hall') {
            const newHall = result.icu.halls[result.icu.halls.length - 1];
            if (newHall) setActiveTab(newHall.id);
          }
      } else {
          // If no specific ICU object is returned, just refetch. This is a fallback.
          await fetchICU();
      }
      toast({ title: 'Success', description: 'Action completed successfully.' });
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
      await fetchICU(); // Refetch to revert optimistic changes and get latest state.
    }
    return result;
  };

  const handleAddHall = (name: string) => handleAction('add-hall', { name });
  
  const handleRenameHall = (hallId: string, newName: string) => handleAction('rename-hall', { hallId, newName });

  const handleRenameBed = (hallId: string, bedId: string, newName: string) => {
    if (newName.trim()) {
      return handleAction('rename-bed', { hallId, bedId, newName: newName.trim() });
    }
    return Promise.resolve({ success: false, error: 'Bed name cannot be empty.' });
  };
  
  const handleUpdateBedStatus = (hallId: string, bedId: string, status: Bed['status']) => handleAction('update-bed-status', { hallId, bedId, status });
  
  const handleSettingsUpdate = async (formData: FormData) => {
    const result = await updateICU(formData);
    if (result.success) {
        toast({ title: "Success", description: "Settings updated successfully." });
        await fetchICU();
    } else {
        toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  };
  
  const onDischargeAll = (hall: Hall) => handleAction('discharge-all-beds-in-hall', { hallId: hall.id });
    
  const onDeleteHall = (hallToDelete: Hall) => {
    if (activeTab === hallToDelete.id) {
        const currentIndex = icu?.halls?.findIndex(h => h.id === hallToDelete.id) ?? 0;
        if (icu?.halls && icu.halls.length > 1) {
            const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;
            // Ensure the new index is valid before setting tab
            if (icu.halls[newIndex] && icu.halls[newIndex].id !== hallToDelete.id) {
                 setActiveTab(icu.halls[newIndex].id);
            } else if (icu.halls.length > 1) {
                 // Fallback to the first hall if the logic above fails
                 const firstValidHall = icu.halls.find(h => h.id !== hallToDelete.id);
                 setActiveTab(firstValidHall ? firstValidHall.id : 'settings');
            } else {
                 setActiveTab('settings');
            }
        } else {
            setActiveTab('settings');
        }
    }
    return handleAction('delete-hall', { hallId: hallToDelete.id });
  };

  const onAddBed = (hallId: string) => handleAction('add-bed', { hallId });

  const onDeleteBed = (hallId: string, bedId: string) => handleAction('delete-bed', { hallId, bedId });
  
  const onReorderHalls = (hallIds: string[]) => handleAction('reorder-halls', { hallIds });
  

  return (
      <Dialog open={open} onOpenChange={(isOpen) => {
          onOpenChange(isOpen);
          if (!isOpen) onManagementClose();
      }}>
        <DialogContent className="max-w-4xl w-full max-h-[90vh] flex flex-col">
            <DialogHeader>
                <DialogTitle>Manage Halls &amp; Beds for {icu?.name}</DialogTitle>
            </DialogHeader>
            <div className="flex-grow overflow-auto pr-6 -mr-6">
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
                  onReorderHalls={onReorderHalls}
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
