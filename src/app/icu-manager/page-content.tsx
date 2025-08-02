
'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { manageHallsAndBeds, getICUById } from '@/lib/actions';
import type { ICU as IcuData, Hall, Bed } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';


const IcuManagerPage: React.FC<{initialIcu: IcuData}> = ({ initialIcu }) => {
  const [icuData, setIcuData] = useState<IcuData | null>(initialIcu);
  const [newHallName, setNewHallName] = useState('');
  const [newBedNames, setNewBedNames] = useState<{ [hallId: string]: string }>({});
  const { toast } = useToast();
  const router = useRouter();

  const refetchIcu = async () => {
    if (!icuData) return;
    const freshIcuData = await getICUById(icuData.id);
    if(freshIcuData) {
        setIcuData(freshIcuData);
    }
  }

  const handleAddHall = async () => {
    if (!icuData || !newHallName.trim()) return;
    const result = await manageHallsAndBeds(icuData.id, 'add-hall', { name: newHallName });
    if(result.success) {
        await refetchIcu();
        setNewHallName('');
    } else {
        toast({ title: "Error", description: result.error, variant: 'destructive' });
    }
  };

  const handleRemoveHall = async (hallId: string) => {
    if (!icuData) return;
    const result = await manageHallsAndBeds(icuData.id, 'delete-hall', { hallId });
    if(result.success) {
        await refetchIcu();
    } else {
        toast({ title: "Error", description: result.error, variant: 'destructive' });
    }
  };

  const handleAddBed = async (hallId: string) => {
    if (!icuData || !newBedNames[hallId]?.trim()) return;

    const result = await manageHallsAndBeds(icuData.id, 'rename-bed', { hallId, bedId: 'new', newName: newBedNames[hallId] });
     if(result.success) {
        await refetchIcu();
        setNewBedNames(prev => ({ ...prev, [hallId]: '' }));
    } else {
        const addBedResult = await manageHallsAndBeds(icuData.id, 'add-bed', { hallId, name: newBedNames[hallId] });
        if(addBedResult.success) {
          await refetchIcu();
          setNewBedNames(prev => ({ ...prev, [hallId]: '' }));
        } else {
          toast({ title: "Error", description: addBedResult.error, variant: 'destructive' });
        }
    }
  };

  const handleRemoveBed = async (hallId: string, bedId: string) => {
    if (!icuData) return;
     const result = await manageHallsAndBeds(icuData.id, 'delete-bed', { hallId, bedId });
    if(result.success) {
        await refetchIcu();
    } else {
        toast({ title: "Error", description: result.error, variant: 'destructive' });
    }
  };

  if (!icuData) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex items-center mb-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft />
        </Button>
        <h1 className="text-2xl font-bold ml-2">Manage {icuData.name} Halls and Beds</h1>
      </div>


      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Add New Hall</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-2">
            <Input
              placeholder="Hall Name"
              value={newHallName}
              onChange={(e) => setNewHallName(e.target.value)}
            />
            <Button onClick={handleAddHall}>Add Hall</Button>
          </div>
        </CardContent>
      </Card>

      {icuData.halls?.map(hall => (
        <Card key={hall.id} className="mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{hall.name}</CardTitle>
            <Button variant="destructive" size="sm" onClick={() => handleRemoveHall(hall.id)}>Remove Hall</Button>
          </CardHeader>
          <CardContent>
            <h3 className="text-lg font-semibold mb-2">Beds in {hall.name}:</h3>
            <ul className="list-disc pl-5 mb-4 space-y-2">
              {hall.beds.map(bed => (
                <li key={bed.id} className="flex justify-between items-center">
                  {bed.name}
                  <Button variant="destructive" size="sm" onClick={() => handleRemoveBed(hall.id, bed.id)}>Remove</Button>
                </li>
              ))}
            </ul>
            <div className="flex space-x-2 mt-4">
              <Input
                placeholder="New Bed Name"
                value={newBedNames[hall.id] || ''}
                onChange={(e) => setNewBedNames(prev => ({ ...prev, [hall.id]: e.target.value }))}
              />
              <Button onClick={() => handleAddBed(hall.id)}>Add Bed</Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default IcuManagerPage;
