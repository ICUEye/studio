

'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed } from '@/lib/types';
import { revalidatePath } from 'next/cache';

// In-memory store to simulate a database.
const icus: ICU[] = [
  { 
    id: '1', 
    name: 'General ICU', 
    peekPassword: 'peek', 
    editPassword: 'edit',
    supervisorPassword: 'supervisor1',
    halls: [
        { 
            id: 'h1', 
            name: 'Hall A', 
            beds: [
                { id: 'b1', name: '1', patient: { id: '1234567890', name: 'John Doe', age: 65, admissionDate: '2024-07-20T10:00:00Z', lastUpdated: '2024-07-20T10:00:00Z', gender: 'Male', vasopressors: 'Norepinephrine', anticoagulant: '', isolationRequired: true, canBeTransferred: false, feeding: 'NG Tube', sofaScore: 12, apacheScore: 28, diagnosis: 'Pneumonia' }, status: 'Isolation' },
                { id: 'b2', name: '2', patient: { id: '2345678901', name: 'Jane Smith', age: 48, admissionDate: '2024-07-10T15:30:00Z', lastUpdated: '2024-07-24T10:00:00Z', gender: 'Female', oxygenationType: ['Ventilator'], canBeTransferred: true, feeding: 'IV', sofaScore: 8, apacheScore: 22, diagnosis: 'Sepsis', intubationDate: '2024-07-11T00:00:00Z' }, status: 'CPR' },
                { id: 'b3', name: '3', status: null, isBooked: false, isUnavailable: true }
            ] 
        },
        {
            id: 'h2',
            name: 'Hall B',
            beds: [
                { id: 'b4', name: '1', patient: { id: '3456789012', name: 'Peter Jones', age: 72, admissionDate: '2024-07-21T08:00:00Z', lastUpdated: '2024-07-21T08:00:00Z', gender: 'Male', feeding: 'Oral', sofaScore: 5, apacheScore: 18, diagnosis: 'Myocardial Infarction' }, status: null },
                { id: 'b5', name: '2', status: null, isBooked: true, isUnavailable: false }
            ]
        }
    ]
  },
  { 
    id: '2', 
    name: 'Cardiac ICU', 
    peekPassword: 'peek', 
    editPassword: 'edit',
    supervisorPassword: 'supervisor2',
    halls: [
      {
        id: 'h3',
        name: 'Heart Hall',
        beds: [
          { id: 'b6', name: '1', patient: { id: '4567890123', name: 'Emily White', age: 55, admissionDate: '2024-07-23T12:00:00Z', lastUpdated: '2024-07-23T12:00:00Z', gender: 'Female', feeding: '', sofaScore: 9, apacheScore: 25, diagnosis: 'Heart Failure' }, status: null },
          { id: 'b7', name: '2', status: null }
        ]
      }
    ]
  },
  { id: '3', name: 'Neurological ICU', peekPassword: 'peek', editPassword: 'edit', supervisorPassword: 'supervisor3', halls: [] },
];

let nextId = 4;
let nextHallId = 4;
let nextBedId = 8;
let adminPassword = 'Saja';

// This is a simulation of a session store. In a real app, use a secure session management library.
const sessionStore: { [key: string]: { accessLevel: 'view' | 'edit', timestamp: number } } = {};
const SESSION_TTL = 5 * 60 * 1000; // 5 minutes

function createToken(icuId: string, accessLevel: 'view' | 'edit'): string {
    const token = `${icuId}-${accessLevel}-${Date.now()}`;
    sessionStore[token] = { accessLevel, timestamp: Date.now() };
    return token;
}

function validateToken(token: string): { accessLevel: 'view' | 'edit' } | null {
    const session = sessionStore[token];
    if (!session) return null;
    
    if (Date.now() - session.timestamp > SESSION_TTL) {
        delete sessionStore[token];
        return null;
    }
    return { accessLevel: session.accessLevel };
}


export async function checkAdminPassword(prevState: any, formData: FormData) {
    const password = formData.get('password') as string;
    if (password === adminPassword) {
        return { success: true };
    }
    return { success: false, error: 'Incorrect password. Please try again.' };
}

export async function authenticateICU(icuId: string, password: string): Promise<{ success: boolean; error?: string; token?: string, accessLevel?: 'view' | 'edit' }> {
    const icu = icus.find((i) => i.id === icuId);
    if (!icu) {
        return { success: false, error: 'ICU not found.' };
    }
    let accessLevel: 'view' | 'edit' | null = null;
    if (password === icu.editPassword) {
        accessLevel = 'edit';
    } else if (password === icu.peekPassword) {
        accessLevel = 'view';
    }

    if (accessLevel) {
        const token = createToken(icuId, accessLevel);
        return { success: true, token, accessLevel };
    }

    return { success: false, error: 'Incorrect password.' };
}


export async function updateAdminPassword(prevState: ManagePasswordState, formData: FormData): Promise<ManagePasswordState> {
  const newPassword = formData.get('newPassword') as string;
  
  if (!newPassword) {
    return { error: 'New password cannot be empty.' };
  }
  
  adminPassword = newPassword;

  revalidatePath('/icus', 'layout');

  return { success: 'Password updated successfully' };
}

export async function getICUs(): Promise<Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[]> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return JSON.parse(JSON.stringify(icus.map(({halls, peekPassword, editPassword, supervisorPassword, ...rest}) => rest)));
}

export async function getICUById(id: string, token: string): Promise<{ icu?: ICU, accessLevel?: 'view' | 'edit', error?: string }> {
    const session = validateToken(token);
    if (!session) {
        return { error: 'Invalid or expired session.' };
    }
    
    const icu = icus.find((icu) => icu.id === id);
    if (!icu) {
        return { error: 'ICU not found.' };
    }

    // Don't send passwords to the client
    const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = icu;

    return { icu: JSON.parse(JSON.stringify(secureIcu)), accessLevel: session.accessLevel };
}

export async function addICU(prevState: any, formData: FormData) {
  const name = formData.get('name') as string;
  const peekPassword = formData.get('peekPassword') as string;
  const editPassword = formData.get('editPassword') as string;
  const supervisorPassword = formData.get('supervisorPassword') as string;


  if (!name || !peekPassword || !editPassword || !supervisorPassword) {
    return { error: 'All fields are required.' };
  }

  const newICU: ICU = {
    id: String(nextId++),
    name,
    peekPassword,
    editPassword,
    supervisorPassword,
    halls: [],
  };

  icus.push(newICU);
  revalidatePath('/icus', 'layout');
  return { success: true };
}

export async function updateICU(formData: FormData) {
  const id = formData.get('id') as string;
  const name = formData.get('name') as string;
  const peekPassword = formData.get('peekPassword') as string;
  const editPassword = formData.get('editPassword') as string;
  const supervisorPassword = formData.get('supervisorPassword') as string;

  const icuIndex = icus.findIndex((icu) => icu.id === id);

  if (icuIndex === -1) {
    return { error: 'ICU not found.' };
  }

  if (name) icus[icuIndex].name = name;
  if (peekPassword) icus[icuIndex].peekPassword = peekPassword;
  if (editPassword) icus[icuIndex].editPassword = editPassword;
  if (supervisorPassword) icus[icuIndex].supervisorPassword = supervisorPassword;
  
  revalidatePath('/icus', 'layout');
  revalidatePath(`/icus/${id}`, 'page');
  return { success: true };
}

export async function deleteICU(id: string) {
  const icuIndex = icus.findIndex((icu) => icu.id === id);

  if (icuIndex === -1) {
    return { error: 'ICU not found.' };
  }

  icus.splice(icuIndex, 1);
  revalidatePath('/icus', 'layout');
  revalidatePath(`/icus/${id}`, 'page');
  return { success: true };
}

export async function updatePatientDetails(icuId: string, bedId: string, patientData: Patient) {
    const icu = icus.find(i => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };

    const hall = icu.halls?.find(h => h.beds.some(b => b.id === bedId));
    if (!hall) return { error: 'Hall not found.' };

    const bed = hall.beds.find(b => b.id === bedId);
    if (!bed) return { error: 'Bed not found.' };

    bed.patient = { ...bed.patient, ...patientData, lastUpdated: new Date().toISOString() };
    bed.isBooked = false; // When patient is added, it's no longer booked
    bed.isUnavailable = false; // Or unavailable

    revalidatePath(`/icus/${icuId}`, 'page');

    return { success: true };
}

export async function manageHallsAndBeds(
  icuId: string, 
  action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'update-bed-extra-status' | 'discharge-all-beds-in-hall' | 'reorder-halls', 
  payload: any
) {
    const icu = icus.find(i => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };
    if (!icu.halls) icu.halls = [];

    switch(action) {
        case 'add-hall': {
            const newHall: Hall = { 
                id: `h${nextHallId++}`, 
                name: payload.name, 
                beds: [] 
            };
            if (payload.withBeds) {
                newHall.beds.push({ id: `b${nextBedId++}`, name: '1', status: null });
                newHall.beds.push({ id: `b${nextBedId++}`, name: '2', status: null });
            }
            icu.halls.push(newHall);
            revalidatePath(`/icus/${icuId}`, 'page');
            return { success: true, hallId: newHall.id };
        }

        case 'delete-hall':
            icu.halls = icu.halls.filter(h => h.id !== payload.hallId);
            revalidatePath(`/icus/${icuId}`, 'page');
            return { success: true };

        case 'rename-hall':
            const hallToRename = icu.halls.find(h => h.id === payload.hallId);
            if (hallToRename) {
                hallToRename.name = payload.newName;
                revalidatePath(`/icus/${icuId}`, 'page');
                return { success: true };
            }
            return { error: 'Hall not found.' };

        case 'add-bed':
            const hallForNewBed = icu.halls.find(h => h.id === payload.hallId);
            if (hallForNewBed) {
                const newBed: Bed = { id: `b${nextBedId++}`, name: payload.name || `${hallForNewBed.beds.length + 1}`, status: null };
                hallForNewBed.beds.push(newBed);
                revalidatePath(`/icus/${icuId}`, 'page');
                return { success: true };
            }
            return { error: 'Hall not found.' };
            
        case 'delete-bed':
             const hallForBedDeletion = icu.halls.find(h => h.id === payload.hallId);
             if (hallForBedDeletion) {
                hallForBedDeletion.beds = hallForBedDeletion.beds.filter(b => b.id !== payload.bedId);
                revalidatePath(`/icus/${icuId}`, 'page');
                return { success: true };
            }
            return { error: 'Hall not found.' };

        case 'update-bed-status':
            const hallForBedStatus = icu.halls.find(h => h.id === payload.hallId);
            if (hallForBedStatus) {
                const bedToUpdate = hallForBedStatus.beds.find(b => b.id === payload.bedId);
                if (bedToUpdate) {
                    bedToUpdate.status = payload.status;
                    revalidatePath(`/icus/${icuId}`, 'page');
                    return { success: true };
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
                    revalidatePath(`/icus/${icuId}`, 'page');
                    return { success: true };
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
                    revalidatePath(`/icus/${icuId}`, 'page');
                    return { success: true };
                }
                return { error: 'Bed not found.' };
            }
            return { error: 'Hall not found.' };
        }

        case 'discharge-all-beds-in-hall': {
            const { hallId } = payload;
            const hall = icu.halls.find(h => h.id === hallId);
            if (hall) {
                hall.beds.forEach(bed => {
                    bed.patient = undefined;
                });
                revalidatePath(`/icus/${icuId}`, 'page');
                return { success: true };
            }
            return { error: 'Hall not found.' };
        }

        case 'reorder-halls': {
            const { hallIds } = payload;
            if (!Array.isArray(hallIds)) {
                return { error: 'Invalid hall IDs provided.' };
            }
            const originalHalls = icu.halls;
            const reorderedHalls = hallIds.map(id => originalHalls.find(h => h.id === id)).filter(Boolean) as Hall[];

            if (reorderedHalls.length !== originalHalls.length) {
                return { error: 'Mismatch in hall IDs.' };
            }
            
            icu.halls = reorderedHalls;

            revalidatePath(`/icus/${icuId}`, 'page');
            return { success: true };
        }
    }
    
    return { error: 'Invalid action.' };
}

export async function getSummary(icuId: string) {
    const icu = icus.find(i => i.id === icuId);
    if (!icu) {
        return null;
    }
    const summary = {
        icuName: icu.name,
        halls: icu.halls?.map(hall => ({
            hallName: hall.name,
            beds: hall.beds.map(bed => {
                if (!bed.patient) {
                    const status = bed.isBooked ? 'Booked' : bed.isUnavailable ? 'Unavailable' : 'Empty';
                    return {
                        bedName: bed.name,
                        status: status
                    };
                }
                const p = bed.patient;
                return {
                    bedName: bed.name,
                    status: 'Occupied',
                    patientName: p.name,
                    patientId: p.id,
                    age: p.age,
                    gender: p.gender,
                    admissionDate: p.admissionDate,
                    diagnosis: p.diagnosis,
                    sofaScore: p.sofaScore,
                    apacheScore: p.apacheScore,
                    plan: p.plan,
                    oxygenation: Array.isArray(p.oxygenationType) ? p.oxygenationType.join(', ') : p.oxygenationType,
                }
            })
        }))
    }
    return summary;
}
