
'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed } from '@/lib/types';
import { revalidatePath } from 'next/cache';

// In-memory store to simulate a database.
const icus: ICU[] = [
  { 
    id: '1', 
    name: 'General ICU', 
    peakPassword: 'peak', 
    editPassword: 'edit',
    managementPassword: 'Saja',
    halls: [
        { 
            id: 'h1', 
            name: 'Hall A', 
            beds: [
                { id: 'b1', name: '1', patient: { id: 'p1', name: 'John Doe', age: 65, admissionDate: '2024-07-20T10:00:00Z', lastUpdated: '2024-07-20T10:00:00Z', gender: 'Male', vasopressors: 'Norepinephrine', anticoagulant: '', isolationRequired: true, canBeTransferred: false }, status: 'Isolation' },
                { id: 'b2', name: '2', patient: { id: 'p2', name: 'Jane Smith', age: 48, admissionDate: '2024-07-10T15:30:00Z', lastUpdated: '2024-07-24T10:00:00Z', gender: 'Female', oxygenationType: 'Ventilator', canBeTransferred: true }, status: 'CPR' },
                { id: 'b3', name: '3', status: null, isBooked: false, isUnavailable: true }
            ] 
        },
        {
            id: 'h2',
            name: 'Hall B',
            beds: [
                { id: 'b4', name: '1', patient: { id: 'p3', name: 'Peter Jones', age: 72, admissionDate: '2024-07-21T08:00:00Z', lastUpdated: '2024-07-21T08:00:00Z', gender: 'Male' }, status: null },
                { id: 'b5', name: '2', status: null, isBooked: true, isUnavailable: false }
            ]
        }
    ]
  },
  { 
    id: '2', 
    name: 'Cardiac ICU', 
    peakPassword: 'peak', 
    editPassword: 'edit',
    managementPassword: 'Saja',
    halls: [
      {
        id: 'h3',
        name: 'Heart Hall',
        beds: [
          { id: 'b6', name: '1', patient: { id: 'p4', name: 'Emily White', age: 55, admissionDate: '2024-07-23T12:00:00Z', lastUpdated: '2024-07-23T12:00:00Z', gender: 'Female' }, status: null },
          { id: 'b7', name: '2', status: null }
        ]
      }
    ]
  },
  { id: '3', name: 'Neurological ICU', peakPassword: 'peak', editPassword: 'edit', managementPassword: 'Saja', halls: [] },
];

let nextId = 4;
let nextHallId = 4;
let nextBedId = 8;
let nextPatientId = 5;
let managePassword = 'me';

export async function checkManagePassword(password: string) {
    return { success: password === managePassword };
}


export async function updateManagePassword(prevState: ManagePasswordState, formData: FormData): Promise<ManagePasswordState> {
  const newPassword = formData.get('newPassword') as string;
  
  if (!newPassword) {
    return { error: 'New password cannot be empty.' };
  }
  
  managePassword = newPassword;

  revalidatePath('/icus/edit');
  revalidatePath('/icus');

  return { success: 'Management password updated successfully.' };
}

export async function getICUs(): Promise<ICU[]> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return JSON.parse(JSON.stringify(icus.map(({halls, ...rest}) => rest)));
}

export async function getICUById(id: string): Promise<ICU | undefined> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const icu = icus.find((icu) => icu.id === id);
    return icu ? JSON.parse(JSON.stringify(icu)) : undefined;
}

export async function addICU(prevState: any, formData: FormData) {
  const name = formData.get('name') as string;
  const peakPassword = formData.get('peakPassword') as string;
  const editPassword = formData.get('editPassword') as string;

  if (!name || !peakPassword || !editPassword) {
    return { error: 'All fields are required.' };
  }

  const newICU: ICU = {
    id: String(nextId++),
    name,
    peakPassword,
    editPassword,
    managementPassword: 'Saja',
    halls: [],
  };

  icus.push(newICU);
  revalidatePath('/icus/edit');
  revalidatePath('/icus');
  return { success: 'ICU added successfully.' };
}

export async function updateICU(formData: FormData) {
  const id = formData.get('id') as string;
  const name = formData.get('name') as string;
  const peakPassword = formData.get('peakPassword') as string;
  const editPassword = formData.get('editPassword') as string;
  const managementPassword = formData.get('managementPassword') as string;

  const icuIndex = icus.findIndex((icu) => icu.id === id);

  if (icuIndex === -1) {
    return { error: 'ICU not found.' };
  }

  if (name) icus[icuIndex].name = name;
  if (peakPassword) icus[icuIndex].peakPassword = peakPassword;
  if (editPassword) icus[icuIndex].editPassword = editPassword;
  if (managementPassword) icus[icuIndex].managementPassword = managementPassword;
  
  revalidatePath('/icus/edit');
  revalidatePath('/icus');
  revalidatePath(`/icus/${id}`);
  return { success: 'ICU updated successfully.' };
}

export async function deleteICU(id: string) {
  const icuIndex = icus.findIndex((icu) => icu.id === id);

  if (icuIndex === -1) {
    return { error: 'ICU not found.' };
  }

  icus.splice(icuIndex, 1);
  revalidatePath('/icus/edit');
  revalidatePath('/icus');
  return { success: 'ICU deleted successfully.' };
}

export async function updatePatientDetails(icuId: string, bedId: string, patientData: Patient) {
    const icu = icus.find(i => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };

    const hall = icu.halls?.find(h => h.beds.some(b => b.id === bedId));
    if (!hall) return { error: 'Hall not found.' };

    const bed = hall.beds.find(b => b.id === bedId);
    if (!bed) return { error: 'Bed not found.' };

    const isNew = !bed.patient?.id;
    if (isNew) {
        patientData.id = `p${nextPatientId++}`;
    }

    bed.patient = { ...bed.patient, ...patientData, lastUpdated: new Date().toISOString() };
    bed.isBooked = false; // When patient is added, it's no longer booked
    bed.isUnavailable = false; // Or unavailable

    revalidatePath(`/icus/${icuId}`);

    return { success: isNew ? 'Patient added successfully.' : 'Patient details updated successfully.' };
}

export async function manageHallsAndBeds(
  icuId: string, 
  action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'update-bed-extra-status', 
  payload: any
) {
    const icu = icus.find(i => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };
    if (!icu.halls) icu.halls = [];

    switch(action) {
        case 'add-hall':
            const newHall: Hall = { id: `h${nextHallId++}`, name: payload.name, beds: [] };
            icu.halls.push(newHall);
            revalidatePath(`/icus/${icuId}`);
            return { success: 'Hall added successfully.' };

        case 'delete-hall':
            icu.halls = icu.halls.filter(h => h.id !== payload.hallId);
            revalidatePath(`/icus/${icuId}`);
            return { success: 'Hall deleted successfully.' };

        case 'rename-hall':
            const hallToRename = icu.halls.find(h => h.id === payload.hallId);
            if (hallToRename) {
                hallToRename.name = payload.newName;
                revalidatePath(`/icus/${icuId}`);
                return { success: 'Hall renamed successfully.' };
            }
            return { error: 'Hall not found.' };

        case 'add-bed':
            const hallForNewBed = icu.halls.find(h => h.id === payload.hallId);
            if (hallForNewBed) {
                const newBed: Bed = { id: `b${nextBedId++}`, name: `${hallForNewBed.beds.length + 1}`, status: null };
                hallForNewBed.beds.push(newBed);
                revalidatePath(`/icus/${icuId}`);
                return { success: 'Bed added successfully.' };
            }
            return { error: 'Hall not found.' };
            
        case 'delete-bed':
             const hallForBedDeletion = icu.halls.find(h => h.id === payload.hallId);
             if (hallForBedDeletion) {
                hallForBedDeletion.beds = hallForBedDeletion.beds.filter(b => b.id !== payload.bedId);
                revalidatePath(`/icus/${icuId}`);
                return { success: 'Bed deleted successfully.' };
            }
            return { error: 'Hall not found.' };

        case 'update-bed-status':
            const hallForBedStatus = icu.halls.find(h => h.id === payload.hallId);
            if (hallForBedStatus) {
                const bedToUpdate = hallForBedStatus.beds.find(b => b.id === payload.bedId);
                if (bedToUpdate) {
                    bedToUpdate.status = payload.status;
                    revalidatePath(`/icus/${icuId}`);
                    return { success: 'Bed status updated.' };
                }
                return { error: 'Bed not found.' };
            }
            return { error: 'Hall not found.' };
        
        case 'rename-bed':
            const hallToFind = icu.halls.find(h => h.id === payload.hallId);
            if (hallToFind) {
                const bedToRename = hallToFind.beds.find(b => b.id === payload.bedId);
                if (bedToRename) {
                    bedToRename.name = payload.newName;
                    revalidatePath(`/icus/${icuId}`);
                    return { success: 'Bed renamed successfully.' };
                }
                return { error: 'Bed not found.' };
            }
            return { error: 'Hall not found.' };
        
        case 'update-bed-extra-status': {
            const { hallId, bedId, isBooked, isUnavailable } = payload;
            const hall = icu.halls.find(h => h.id === hallId);
            if (hall) {
                const bed = hall.beds.find(b => b.id === bedId);
                if (bed) {
                    if(isBooked !== undefined) bed.isBooked = isBooked;
                    if(isUnavailable !== undefined) bed.isUnavailable = isUnavailable;
                    revalidatePath(`/icus/${icuId}`);
                    return { success: 'Bed status updated.' };
                }
                return { error: 'Bed not found.' };
            }
            return { error: 'Hall not found.' };
        }
    }
    
    return { error: 'Invalid action.' };
}

