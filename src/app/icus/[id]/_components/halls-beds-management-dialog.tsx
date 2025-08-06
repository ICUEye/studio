
'use client';

import React, { useState, useEffect, useRef, memo, useCallback, useMemo } from 'react';
import type { ICU, Hall, Bed } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Edit, Save, X, Bed as BedIcon, ArrowUp, ArrowDown } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getICUById, manageHallsAndBeds, updateICU } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';


const ReorderHallsTab = ({ halls, onReorder, isParentSubmitting }: { halls: Hall[], onReorder: (hallIds: string[]) => Promise<any>, isParentSubmitting: boolean }) => {
    const [orderedHalls, setOrderedHalls] = useState(halls);
    const [isSaving, setIsSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        setOrderedHalls(halls);
        setHasChanges(false);
    }, [halls]);

    const handleMove = (index: number, direction: 'up' | 'down') => {
        const newOrderedHalls = [...orderedHalls];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;

        if (targetIndex < 0 || targetIndex >= newOrderedHalls.length) return;

        const [movedItem] = newOrderedHalls.splice(index, 1);
        newOrderedHalls.splice(targetIndex, 0, movedItem);

        setOrderedHalls(newOrderedHalls);
        setHasChanges(true);
    };

    const handleSave = async () => {
        setIsSaving(true);
        const hallIds = orderedHalls.map(h => h.id);
        const result = await onReorder(hallIds);
        setIsSaving(false);

        if (result.success) {
            setHasChanges(false);
        } else {
            toast({ title: 'Error', description: "Failed to save the new order. Please try again.", variant: 'destructive' });
        }
    };
    
    const isBusy = isParentSubmitting || isSaving;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Reorder Halls</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Use the buttons to change the display order of the halls.</p>
                <div className="space-y-2">
                    {orderedHalls.map((hall, index) => (
                        <div
                            key={hall.id}
                            className="flex items-center justify-between p-2 border rounded-md bg-background"
                        >
                            <span className="font-medium">{hall.name}</span>
                            <div className="flex gap-1">
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onClick={() => handleMove(index, 'up')}
                                    disabled={index === 0 || isBusy}
                                    aria-label={`Move ${hall.name} up`}
                                >
                                    <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onClick={() => handleMove(index, 'down')}
                                    disabled={index === orderedHalls.length - 1 || isBusy}
                                    aria-label={`Move ${hall.name} down`}
                                >
                                    <ArrowDown className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="flex justify-end mt-6">
                    <Button onClick={handleSave} disabled={!hasChanges || isBusy}>
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};


const ManagementContent = memo(({
    icu,
    onIcuUpdate,
}: {
    icu: ICU,
    onIcuUpdate: (newIcu?: ICU) => void
}) => {
    const [editingBedId, setEditingBedId] = useState<string | null>(null);
    const [editingBedName, setEditingBedName] = useState('');
    const formRef = useRef<HTMLFormElement>(null);
    const [activeTab, setActiveTab] = useState(icu?.halls?.[0]?.id || 'settings');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        const hallIds = new Set(icu.halls?.map(h => h.id) || []);
        if (!hallIds.has(activeTab) && activeTab !== 'settings' && activeTab !== 'reorder') {
             const firstHallId = icu.halls?.[0]?.id;
             setActiveTab(firstHallId || 'settings');
        }
    }, [icu.halls, activeTab]);

    const handleManagementAction = useCallback(async (action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'discharge-all-beds-in-hall' | 'reorder-halls', payload: any) => {
        if (!icu) return { success: false, error: 'ICU not found.' };
        setIsSubmitting(true);
        const result = await manageHallsAndBeds(icu.id, action, payload);
        setIsSubmitting(false);

        if (result.success) {
            toast({ title: 'Success', description: 'Action completed successfully.' });
            if (result.icu) {
                if (action === 'add-hall') {
                    const newHall = result.icu.halls[result.icu.halls.length - 1];
                    if (newHall) setActiveTab(newHall.id);
                }
                onIcuUpdate(result.icu); 
            } else {
                 onIcuUpdate();
            }
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
        return result;
    }, [icu, onIcuUpdate, toast]);

    const handleSettingsUpdate = useCallback(async (formData: FormData) => {
        setIsSubmitting(true);
        const result = await updateICU(formData);
        setIsSubmitting(false);
        if (result.success) {
            toast({ title: "Success", description: "Settings updated successfully." });
            onIcuUpdate();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    }, [onIcuUpdate, toast]);

    const handleDeleteHall = useCallback(async (hallId: string) => {
        await handleManagementAction('delete-hall', { hallId });
    }, [handleManagementAction]);
    
    if (!icu) {
        return <div className="flex justify-center items-center h-64"><p>Loading ICU data...</p></div>;
    }
    
    return (
     <div className="space-y-4">
       <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="flex items-center gap-4 mb-4">
                <TabsList className="flex-wrap h-auto">
                    {icu.halls?.map((hall) => (
                        <TabsTrigger key={hall.id} value={hall.id} disabled={isSubmitting}>{hall.name}</TabsTrigger>
                    ))}
                    <TabsTrigger value="reorder" disabled={isSubmitting}>Reorder Halls</TabsTrigger>
                    <TabsTrigger value="settings" disabled={isSubmitting}>System Settings</TabsTrigger>
                </TabsList>
                <AddHallDialog onAddHall={(name) => handleManagementAction('add-hall', { name })} disabled={isSubmitting} />
            </div>

            {icu.halls?.map((hall) => (
                <TabsContent key={hall.id} value={hall.id} className="mt-0">
                    <Card>
                        <CardHeader className="flex-row items-center justify-between">
                             <CardTitle>{hall.name}</CardTitle>
                             <div className="flex items-center gap-1">
                                <RenameHallDialog hall={hall} onRenameHall={(hallId, newName) => handleManagementAction('rename-hall', { hallId, newName })} disabled={isSubmitting}/>
                                <AlertDialog>
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="icon" variant="ghost" className="h-8 w-8" disabled={isSubmitting}>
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
                                        <AlertDialogAction onClick={() => handleManagementAction('discharge-all-beds-in-hall', { hallId: hall.id })} disabled={isSubmitting}>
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
                                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" disabled={isSubmitting}>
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
                                        <AlertDialogAction onClick={() => handleDeleteHall(hall.id)} disabled={isSubmitting}>Delete</AlertDialogAction>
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
                                        isSubmitting={isSubmitting}
                                        onRenameBed={async (bedId, newName) => {
                                            if (newName.trim()) {
                                                await handleManagementAction('rename-bed', { hallId: hall.id, bedId, newName });
                                            }
                                            setEditingBedId(null);
                                            setEditingBedName('');
                                        }}
                                        onUpdateBedStatus={(bedId, status) => handleManagementAction('update-bed-status', { hallId: hall.id, bedId, status })}
                                        onDeleteBed={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleManagementAction('delete-bed', { hallId: hall.id, bedId: bed.id });
                                        }}
                                    />
                                ))}
                                <Button variant="outline" className="w-full h-full min-h-[120px] bg-background" disabled={isSubmitting} onClick={(e) => {
                                    e.preventDefault();
                                    handleManagementAction('add-bed', { hallId: hall.id });
                                    }}>
                                    <Plus className="mr-2 h-4 w-4"/> Add Bed
                                </Button>
                           </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            ))}
            
            <TabsContent value="reorder" className="mt-0">
                <ReorderHallsTab halls={icu.halls || []} onReorder={(hallIds) => handleManagementAction('reorder-halls', { hallIds })} isParentSubmitting={isSubmitting} />
            </TabsContent>

            <TabsContent value="settings" className="mt-0">
                <Card>
                    <CardHeader>
                        <CardTitle>System Settings</CardTitle>
                    </CardHeader>
                     <CardContent>
                         <form ref={formRef} onSubmit={(e) => { e.preventDefault(); handleSettingsUpdate(new FormData(e.currentTarget)); }} className="space-y-4">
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
                                                handleSettingsUpdate(formData);
                                            }}
                                            disabled={isSubmitting}
                                        />
                                        <span>µmol/L</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end col-span-full pt-4">
                                <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Settings'}</Button>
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


export function HallsBedsManagementDialog({
    icuId,
    open,
    onOpenChange,
    onDataChanged
}: {
    icuId: string | null,
    open: boolean,
    onOpenChange: (open: boolean) => void,
    onDataChanged: () => void,
}) {
  const [icu, setIcu] = useState<ICU | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchICUData = useCallback(async () => {
    if (!icuId) return;
    setLoading(true);
    try {
        const { icu: fetchedIcu, error } = await getICUById(icuId);
        if (error) {
            toast({ title: 'Error', description: error, variant: 'destructive' });
        } else if (fetchedIcu) {
            setIcu(fetchedIcu);
        }
    } catch (e) {
        console.error("Failed to fetch ICU data for dialog", e);
        toast({ title: 'Error', description: 'Failed to fetch ICU data.', variant: 'destructive' });
    } finally {
        setLoading(false);
    }
  }, [icuId, toast]);

  useEffect(() => {
    if (open) {
        fetchICUData();
    } else {
        // Reset state when closing
        setIcu(null);
        setLoading(true);
    }
  }, [open, fetchICUData]);

  const handleIcuUpdate = useCallback((newIcuState?: ICU) => {
      onDataChanged(); // Notify parent to refetch its own data
      if (newIcuState) {
          setIcu(newIcuState); // Use the more recent state if available
      } else {
          fetchICUData(); // Otherwise, refetch data for the dialog
      }
  }, [onDataChanged, fetchICUData]);


  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl w-full max-h-[90vh] flex flex-col">
            <DialogHeader>
                <DialogTitle>Manage Halls &amp; Beds for {icu?.name || 'ICU'}</DialogTitle>
            </DialogHeader>
            <div className="flex-grow overflow-auto pr-6 -mr-6">
              {loading ? (
                <div className="space-y-4">
                    <Skeleton className="h-10 w-1/2" />
                    <Skeleton className="h-64 w-full" />
                </div>
              ) : icu ? (
                <ManagementContent
                  icu={icu}
                  onIcuUpdate={handleIcuUpdate}
                />
              ) : (
                <div className="flex justify-center items-center h-full"><p>Could not load ICU data.</p></div>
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

const AddHallDialog = ({ onAddHall, disabled }: { onAddHall: (name: string) => Promise<any>, disabled?: boolean }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [newHallName, setNewHallName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

     useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                inputRef.current?.focus();
            }, 100);
        }
    }, [isOpen]);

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
                <Button disabled={disabled}><Plus className="mr-2 h-4 w-4"/> Add Hall</Button>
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
                            ref={inputRef}
                            value={newHallName}
                            onChange={(e) => setNewHallName(e.target.value)}
                            placeholder="Enter hall name"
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

const RenameHallDialog = ({ hall, onRenameHall, disabled }: { hall: Hall, onRenameHall: (hallId: string, newName: string) => Promise<any>, disabled?: boolean }) => {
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
                        <Button size="icon" variant="ghost" className="h-8 w-8" disabled={disabled}>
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

const BedCard = ({ bed, hallId, editingBedId, setEditingBedId, editingBedName, setEditingBedName, onRenameBed, onUpdateBedStatus, onDeleteBed, isSubmitting }: {
    bed: Bed,
    hallId: string,
    editingBedId: string | null,
    setEditingBedId: (id: string | null) => void,
    editingBedName: string,
    setEditingBedName: (name: string) => void,
    onRenameBed: (bedId: string, newName: string) => Promise<any>,
    onUpdateBedStatus: (bedId: string, status: Bed['status']) => void,
    onDeleteBed: (event: React.MouseEvent) => void,
    isSubmitting: boolean;
}) => {
    const handleSaveRename = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        e.stopPropagation();
        onRenameBed(bed.id, editingBedName);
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
                        <p className="font-semibold text-sm">Bed {bed.name || bed.id}</p>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingBedId(bed.id); setEditingBedName(bed.name || '');}} disabled={isSubmitting}>
                            <Edit className="h-4 w-4" />
                        </Button>
                    </div>
                )}
                <AlertDialog>
                    <AlertDialogTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" disabled={isSubmitting}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete <strong>Bed {bed.name || bed.id}</strong>.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={(e) => e.stopPropagation()}>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={onDeleteBed}>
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
                onValueChange={(value) => onUpdateBedStatus(bed.id, value === 'None' ? null : value as Bed['status'])}
                disabled={isSubmitting}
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
