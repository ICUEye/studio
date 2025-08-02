
'use client';

import { useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import type { ICU, Hall, Bed } from '@/lib/types';
import { getICUById, manageHallsAndBeds, updateICU } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Plus, Trash2, Edit, Save, X, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export function HallsBedsManagementDialog({ icuId, onDialogClose, children }: { icuId: string, onDialogClose?: () => void, children?: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [icu, setIcu] = useState<ICU | null>(null);
  const [loading, setLoading] = useState(false);
  const [newHallName, setNewHallName] = useState('');
  const [editingHallId, setEditingHallId] = useState<string | null>(null);
  const [editingHallName, setEditingHallName] = useState('');
  const [editingBedId, setEditingBedId] = useState<string | null>(null);
  const [editingBedName, setEditingBedName] = useState('');
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const fetchICU = useCallback(async () => {
    setLoading(true);
    try {
      const fetchedIcu = await getICUById(icuId);
      setIcu(fetchedIcu || null);
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to fetch ICU data.', variant: 'destructive' });
    }
    setLoading(false);
  }, [icuId, toast]);

  useEffect(() => {
    if (isAuthenticated && isOpen) {
      fetchICU();
    }
  }, [isAuthenticated, fetchICU, isOpen]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
        setIsAuthenticated(false);
        setPassword('');
        setError('');
        if (onDialogClose) {
            onDialogClose();
        }
    }
  };
  
  const handleAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const fetchedIcu = await getICUById(icuId);
    setLoading(false);
    if (password === fetchedIcu?.managementPassword) {
      setError('');
      setPassword('');
      setIsAuthenticated(true);
    } else {
      setError('Incorrect password.');
    }
  };

  const defaultActiveHalls = icu?.halls?.map(hall => hall.id) || [];

  const handleAction = async (action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed', payload: any) => {
    setLoading(true);
    const result = await manageHallsAndBeds(icuId, action, payload);
    if (result.success) {
      await fetchICU(); // Refetch ICU data to show the latest state
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
    setLoading(false);
  };

  const handleAddHall = () => {
    if (newHallName.trim()) {
      handleAction('add-hall', { name: newHallName.trim() });
      setNewHallName('');
    }
  };
  
  const handleRenameHall = (hallId: string) => {
    if (editingHallName.trim()) {
      handleAction('rename-hall', { hallId, newName: editingHallName.trim() });
      setEditingHallId(null);
      setEditingHallName('');
    }
  }

  const handleRenameBed = (hallId: string, bedId: string) => {
    if (editingBedName.trim()) {
      handleAction('rename-bed', { hallId, bedId, newName: editingBedName.trim() });
      setEditingBedId(null);
      setEditingBedName('');
    }
  }

  const handleUpdateBedStatus = (hallId: string, bedId: string, status: Bed['status']) => {
    handleAction('update-bed-status', { hallId, bedId, status });
  }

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

  const trigger = children ? (
    <DialogTrigger asChild>{children}</DialogTrigger>
  ) : (
     <DialogTrigger asChild>
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="outline" size="icon">
                        <Settings className="h-4 w-4" />
                        <span className="sr-only">Manage Halls & Beds</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Manage Halls & Beds</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
      </DialogTrigger>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger}
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {!isAuthenticated ? (
            <>
                <DialogHeader>
                    <DialogTitle>Enter Password</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAccess} className="space-y-4">
                    <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    autoFocus
                    />
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? 'Verifying...' : 'Access'}
                    </Button>
                </form>
            </>
        ) : loading ? (
            <p>Loading...</p>
        ) : (
            <>
                <DialogHeader>
                    <DialogTitle>Manage Halls &amp; Beds for {icu?.name}</DialogTitle>
                </DialogHeader>
                <div className="space-y-6 py-4">
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Halls</h3>
                        <div className="flex gap-2">
                            <Input value={newHallName} onChange={(e) => setNewHallName(e.target.value)} placeholder="New hall name" />
                            <Button onClick={handleAddHall}><Plus className="mr-2 h-4 w-4"/> Add Hall</Button>
                        </div>

                        <Accordion type="multiple" defaultValue={defaultActiveHalls} className="w-full">
                            {icu?.halls?.map((hall) => (
                                <AccordionItem value={hall.id} key={hall.id}>
                                    <AccordionTrigger className="text-lg font-semibold hover:no-underline flex-grow p-4">
                                        <span>{hall.name}</span>
                                    </AccordionTrigger>
                                    <div className="flex justify-between items-center py-4 -mt-16 pr-4">
                                    {editingHallId === hall.id ? (
                                        <div className="flex items-center gap-2 flex-grow ml-4">
                                            <Input value={editingHallName} onChange={e => setEditingHallName(e.target.value)} className="h-8"/>
                                            <Button size="icon" className="h-8 w-8" onClick={() => handleRenameHall(hall.id)}><Save className="h-4 w-4"/></Button>
                                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditingHallId(null)}><X className="h-4 w-4"/></Button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 ml-auto">
                                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEditingHallId(hall.id); setEditingHallName(hall.name);}}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button size="icon" variant="destructive" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); handleAction('delete-hall', { hallId: hall.id }); }}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    )}
                                    </div>
                                    <AccordionContent className="space-y-4">
                                        <h4 className="font-semibold">Beds</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                            {hall.beds.map((bed) => (
                                                <div key={bed.id} className="border p-4 rounded-lg flex flex-col justify-between gap-2">
                                                    <div className="flex justify-between items-start gap-2">
                                                        {editingBedId === bed.id ? (
                                                            <div className="flex items-center gap-2 flex-grow">
                                                                <Input value={editingBedName} onChange={e => setEditingBedName(e.target.value)} className="h-8"/>
                                                                <Button size="icon" className="h-8 w-8" onClick={() => handleRenameBed(hall.id, bed.id)}><Save className="h-4 w-4"/></Button>
                                                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditingBedId(null)}><X className="h-4 w-4"/></Button>
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-2">
                                                                <p className="font-semibold">{bed.name || `Bed ${bed.id}`}</p>
                                                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEditingBedId(bed.id); setEditingBedName(bed.name || '');}}>
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                            </div>
                                                        )}
                                                        <Button size="sm" variant="destructive" onClick={() => handleAction('delete-bed', { hallId: hall.id, bedId: bed.id })}>
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label htmlFor={`status-${bed.id}`}>Status</Label>
                                                        <Select
                                                        value={bed.status || 'None'}
                                                        onValueChange={(value) => handleUpdateBedStatus(hall.id, bed.id, value === 'None' ? null : value as Bed['status'])}
                                                        >
                                                            <SelectTrigger id={`status-${bed.id}`}>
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
                                            ))}
                                            <Button variant="outline" className="h-full min-h-[100px]" onClick={() => handleAction('add-bed', { hallId: hall.id })}>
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
                                <Label htmlFor="managementPassword">Management Password</Label>
                                <div className="flex gap-2">
                                <Input id="managementPassword" name="managementPassword" type="password" placeholder="New management password" />
                                <Button type="submit">Save Password</Button>
                                </div>
                            </form>
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="secondary">Close</Button>
                        </DialogClose>
                    </DialogFooter>
                </div>
            </>
        )}
      </DialogContent>
    </Dialog>
  );
}

    