'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { mockIcuData } from '@/lib/mockData'; // Assuming you have mock data here
import { addHall, removeHall, addBed, removeBed } from '@/lib/actions'; // Assuming actions for hall and bed management
import { RevalidatePathOptions } from 'next/dist/lib/revalidate-path-options'; // Import RevalidatePathOptions

interface Hall {
  id: string;
  name: string;
  beds: Bed[];
}

interface Bed {
  id: string;
  name: string;
}

interface IcuData {
  id: string;
  name: string;
  halls: Hall[];
}

const IcuManagerPage: React.FC = () => {
  const [icuData, setIcuData] = useState<IcuData | null>(null);
  const [newHallName, setNewHallName] = useState('');
  const [newBedNames, setNewBedNames] = useState<{ [hallId: string]: string }>({});

  useEffect(() => {
    // Fetch initial ICU data (mocked for now)
    setIcuData(mockIcuData);
  }, []);

  const handleAddHall = async () => {
    if (!icuData || !newHallName.trim()) return;

    const newHall = { id: Date.now().toString(), name: newHallName, beds: [] };
    const updatedIcuData = { ...icuData, halls: [...icuData.halls, newHall] };
    setIcuData(updatedIcuData);
    setNewHallName('');

    // Call the action to add the hall
    await addHall(icuData.id, newHall.name);
    // revalidatePath based on your needs
    // revalidatePath('/icu-manager');
  };

  const handleRemoveHall = async (hallId: string) => {
    if (!icuData) return;

    const updatedHalls = icuData.halls.filter(hall => hall.id !== hallId);
    const updatedIcuData = { ...icuData, halls: updatedHalls };
    setIcuData(updatedIcuData);

    // Call the action to remove the hall
    await removeHall(icuData.id, hallId);
    // revalidatePath based on your needs
    // revalidatePath('/icu-manager');
  };

  const handleAddBed = async (hallId: string) => {
    if (!icuData || !newBedNames[hallId]?.trim()) return;

    const newBed = { id: Date.now().toString(), name: newBedNames[hallId] };
    const updatedHalls = icuData.halls.map(hall => {
      if (hall.id === hallId) {
        return { ...hall, beds: [...hall.beds, newBed] };
      }
      return hall;
    });
    const updatedIcuData = { ...icuData, halls: updatedHalls };
    setIcuData(updatedIcuData);
    setNewBedNames(prev => ({ ...prev, [hallId]: '' }));

    // Call the action to add the bed
    await addBed(icuData.id, hallId, newBed.name);
    // revalidatePath based on your needs
    // revalidatePath('/icu-manager');
  };

  const handleRemoveBed = async (hallId: string, bedId: string) => {
    if (!icuData) return;

    const updatedHalls = icuData.halls.map(hall => {
      if (hall.id === hallId) {
        const updatedBeds = hall.beds.filter(bed => bed.id !== bedId);
        return { ...hall, beds: updatedBeds };
      }
      return hall;
    });
    const updatedIcuData = { ...icuData, halls: updatedHalls };
    setIcuData(updatedIcuData);

    // Call the action to remove the bed
    await removeBed(icuData.id, hallId, bedId);
    // revalidatePath based on your needs
    // revalidatePath('/icu-manager');
  };

  if (!icuData) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Manage {icuData.name} Halls and Beds</h1>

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

      {icuData.halls.map(hall => (
        <Card key={hall.id} className="mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{hall.name}</CardTitle>
            <Button variant="destructive" size="sm" onClick={() => handleRemoveHall(hall.id)}>Remove Hall</Button>
          </CardHeader>
          <CardContent>
            <h3 className="text-lg font-semibold mb-2">Beds in {hall.name}:</h3>
            <ul className="list-disc pl-5 mb-4">
              {hall.beds.map(bed => (
                <li key={bed.id} className="flex justify-between items-center">
                  {bed.name}
                  <Button variant="destructive" size="sm" onClick={() => handleRemoveBed(hall.id, bed.id)}>Remove</Button>
                </li>
              ))}
            </ul>
            <div className="flex space-x-2 mt-4">
              <Input
                placeholder="Bed Name"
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