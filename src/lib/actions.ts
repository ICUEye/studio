
'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import fs from 'fs';
import path from 'path';

// --- Singleton In-Memory DB Setup ---
let db: any;

function getDb() {
  if (!db) {
    try {
      const dbPath = path.join(process.cwd(), 'data', 'db.json');
      const dbJson = fs.readFileSync(dbPath, 'utf-8');
      db = JSON.parse(dbJson);
      console.log('Database loaded successfully.');
    } catch (error) {
      console.error("Failed to read or parse db.json, this is a critical error:", error);
      // In a real production environment, you might want to throw an error
      // or have a more robust fallback mechanism. For this prototype,
      // we will initialize with a default empty structure.
      db = { icus: [], adminPassword: 'Saja', nextId: 1, nextHallId: 1, nextBedId: 1 };
    }
  }
  return db;
}

// Initialize the database on first load
getDb();

// --- Data Access Functions ---

const getIcusRaw = () => {
    return getDb().icus;
}

const getAdminPassword = () => {
    return getDb().adminPassword;
}

// --- Server Actions ---

export async function checkAdminPassword(formData: FormData): Promise<{success: boolean, error?: string}> {
    const password = formData.get('password') as string;
    if (password === getAdminPassword()) {
        return { success: true };
    }
    return { success: false, error: 'Incorrect password. Please try again.' };
}

export async function authenticateICU(formData: FormData): Promise<{ success: boolean; error?: string; redirectUrl?: string }> {
    const icuId = formData.get('icuId') as string;
    const password = formData.get('password') as string;
    
    if (!icuId || !password) {
        return { success: false, error: 'ICU ID and password are required.' };
    }

    const icu = getIcusRaw().find((i: ICU) => i.id === icuId);

    if (!icu) {
        return { success: false, error: 'ICU not found.' };
    }

    if (password === icu.editPassword) {
        return { success: true, redirectUrl: `/icus/${icu.id}?access=edit` };
    }
    if (password === icu.peekPassword) {
        return { success: true, redirectUrl: `/icus/${icu.id}?access=view` };
    }
    
    return { success: false, error: 'Incorrect password.' };
}

export async function authenticateSupervisor(icuId: string, password: string): Promise<{ success: boolean; error?: string; }> {
    const icu = getIcusRaw().find((i: ICU) => i.id === icuId);
    if (!icu) {
        return { success: false, error: 'ICU not found.' };
    }
    if (password === icu.supervisorPassword) {
        return { success: true };
    }
    return { success: false, error: 'Incorrect password.' };
}

export async function updateAdminPassword(formData: FormData): Promise<ManagePasswordState> {
  const newPassword = formData.get('newPassword') as string;
  
  if (!newPassword) {
    return { error: 'New password cannot be empty.' };
  }
  
  getDb().adminPassword = newPassword;

  revalidatePath('/icus', 'layout');
  return { success: 'Password updated successfully' };
}

export async function getICUs(): Promise<Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[]> {
  const icus = getIcusRaw();
  // Return a deep copy to prevent mutation of sensitive fields on the client
  const safeIcus = JSON.parse(JSON.stringify(icus));
  return safeIcus.map(({halls, peekPassword, editPassword, supervisorPassword, ...rest}: ICU) => rest);
}

export async function getICUById(id: string): Promise<{ icu?: ICU, error?: string }> {
    const icu = getIcusRaw().find((icu: ICU) => icu.id === id);
    if (!icu) {
        return { error: 'ICU not found.' };
    }
    // Return a deep copy to prevent mutation of sensitive fields on the client
    const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = JSON.parse(JSON.stringify(icu));
    return { icu: secureIcu };
}

export async function addICU(formData: FormData) {
  const name = formData.get('name') as string;
  const peekPassword = formData.get('peekPassword') as string;
  const editPassword = formData.get('editPassword') as string;
  const supervisorPassword = formData.get('supervisorPassword') as string;

  if (!name || !peekPassword || !editPassword || !supervisorPassword) {
    return { error: 'All fields are required.' };
  }
  const currentDb = getDb();
  const newICU: ICU = {
    id: String(currentDb.nextId++),
    name,
    peekPassword,
    editPassword,
    supervisorPassword,
    units: 'mg/dL', // Default units
    halls: [],
  };
  currentDb.icus.push(newICU);
  
  revalidatePath('/icus', 'layout');
  return { success: true };
}

export async function updateICU(formData: FormData) {
  const id = formData.get('id') as string;
  const name = formData.get('name') as string;
  const peekPassword = formData.get('peekPassword') as string;
  const editPassword = formData.get('editPassword') as string;
  const supervisorPassword = formData.get('supervisorPassword') as string;
  const units = formData.get('units') as 'mg/dL' | 'µmol/L' | undefined;

  const icuIndex = getIcusRaw().findIndex((icu: ICU) => icu.id === id);
  if (icuIndex === -1) {
    return { error: 'ICU not found.' };
  }
  const icuToUpdate = getIcusRaw()[icuIndex];
  if (name) icuToUpdate.name = name;
  if (peekPassword) icuToUpdate.peekPassword = peekPassword;
  if (editPassword) icuToUpdate.editPassword = editPassword;
  if (supervisorPassword) icuToUpdate.supervisorPassword = supervisorPassword;
  if (units) icuToUpdate.units = units;

  revalidatePath('/icus');
  revalidatePath(`/icus/${id}`);
  return { success: true };
}

export async function deleteICU(id: string) {
    const db = getDb();
    const icuIndex = db.icus.findIndex((icu: ICU) => icu.id === id);
    if (icuIndex === -1) {
        return { error: 'ICU not found.' };
    }
    db.icus.splice(icuIndex, 1);
    
    revalidatePath('/icus', 'layout');
    return { success: true };
}

export async function updatePatientDetails(icuId: string, bedId: string, patientData: Patient) {
    const icu = getIcusRaw().find((i: ICU) => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };

    const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
    if (!hall) return { error: 'Hall not found.' };

    const bed = hall.beds.find((b: Bed) => b.id === bedId);
    if (!bed) return { error: 'Bed not found.' };

    bed.patient = { ...bed.patient, ...patientData, lastUpdated: new Date().toISOString() };
    bed.isBooked = false;
    bed.isUnavailable = false;

    revalidatePath(`/icus/${icuId}`);
    return { success: true };
}

export async function dischargePatient(icuId: string, bedId: string) {
    const icu = getIcusRaw().find((i: ICU) => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };

    const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
    if (!hall) return { error: 'Hall not found.' };

    const bed = hall.beds.find((b: Bed) => b.id === bedId);
    if (!bed) return { error: 'Bed not found.' };

    bed.patient = undefined;
    
    revalidatePath(`/icus/${icuId}`);
    return { success: true };
}

export async function manageHallsAndBeds(
  icuId: string, 
  action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'update-bed-extra-status' | 'discharge-all-beds-in-hall' | 'reorder-halls', 
  payload: any
): Promise<{ success: boolean, icu?: ICU, error?: string}> {
    const icu = getIcusRaw().find((i: ICU) => i.id === icuId);
    if (!icu) {
        return { success: false, error: 'ICU not found.'};
    };
    if (!icu.halls) icu.halls = [];
    const currentDb = getDb();

    try {
        switch(action) {
            case 'add-hall': {
                const newHall: Hall = { 
                    id: `h${currentDb.nextHallId++}`, 
                    name: payload.name, 
                    beds: [{ id: `b${currentDb.nextBedId++}`, name: '1', status: null }] 
                };
                icu.halls.push(newHall);
                break;
            }

            case 'delete-hall':
                icu.halls = icu.halls.filter((h: Hall) => h.id !== payload.hallId);
                break;

            case 'rename-hall': {
                const hallToRename = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallToRename) {
                    if (payload.newName.trim() === '') {
                        throw new Error('Hall name cannot be empty.');
                    }
                    hallToRename.name = payload.newName;
                } else {
                    throw new Error('Hall not found.');
                }
                break;
            }
            case 'add-bed': {
                const hallForNewBed = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallForNewBed) {
                    const bedNumbers = hallForNewBed.beds.map(b => parseInt(b.name || '0')).filter(n => !isNaN(n) && n > 0);
                    const nextBedNumber = bedNumbers.length > 0 ? Math.max(...bedNumbers) + 1 : 1;
                    const newBed: Bed = { id: `b${currentDb.nextBedId++}`, name: `${nextBedNumber}`, status: null };
                    hallForNewBed.beds.push(newBed);
                } else {
                    throw new Error('Hall not found.');
                }
                break;
            }
            
            case 'delete-bed': {
                 const hallForBedDeletion = icu.halls.find((h: Hall) => h.id === payload.hallId);
                 if (hallForBedDeletion) {
                     hallForBedDeletion.beds = hallForBedDeletion.beds.filter((b: Bed) => b.id !== payload.bedId);
                 } else {
                     throw new Error('Hall not found.');
                 }
                 break;
            }

            case 'update-bed-status': {
                const hallForBedStatus = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallForBedStatus) {
                    const bedToUpdate = hallForBedStatus.beds.find((b: Bed) => b.id === payload.bedId);
                    if (bedToUpdate) {
                        bedToUpdate.status = payload.status;
                    } else {
                       throw new Error('Bed not found.');
                    }
                } else {
                   throw new Error('Hall not found.');
                }
                break;
            }
            
            case 'rename-bed': {
                const hallToFind = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallToFind) {
                    const bedToRename = hallToFind.beds.find((b: Bed) => b.id === payload.bedId);
                    if (!bedToRename) {
                       throw new Error('Bed not found.');
                    }
                    if (payload.newName.trim() === '') {
                       throw new Error('Bed name cannot be empty.');
                    }
                    const isNameTaken = hallToFind.beds.some(b => b.name === payload.newName && b.id !== payload.bedId);

                    if (isNameTaken) {
                        throw new Error(`Bed name "${payload.newName}" is already in use in this hall.`);
                    }
                    bedToRename.name = payload.newName;
                } else {
                   throw new Error('Hall not found.');
                }
                break;
            }
            
            case 'update-bed-extra-status': {
                const { hallId, bedId, isBooked, isUnavailable } = payload;
                const hall = icu.halls.find((h: Hall) => h.id === hallId || h.beds.some(b => b.id === bedId));
                if (hall) {
                    const bed = hall.beds.find((b: Bed) => b.id === bedId);
                    if (bed) {
                        if(isBooked !== undefined) bed.isBooked = isBooked;
                        if(isUnavailable !== undefined) bed.isUnavailable = isUnavailable;
                    } else {
                       throw new Error('Bed not found.');
                    }
                } else {
                    throw new Error('Hall not found.');
                }
                break;
            }

            case 'discharge-all-beds-in-hall': {
                const { hallId } = payload;
                const hall = icu.halls.find((h: Hall) => h.id === hallId);
                if (hall) {
                    hall.beds.forEach((bed: Bed) => bed.patient = undefined);
                } else {
                    throw new Error('Hall not found.');
                }
                break;
            }

            case 'reorder-halls': {
                const { hallIds } = payload;
                if (!Array.isArray(hallIds)) {
                    throw new Error('Invalid hall IDs provided.');
                }
                const originalHalls = [...icu.halls];
                const reorderedHalls = hallIds
                    .map((id: string) => originalHalls.find((h: Hall) => h.id === id))
                    .filter(Boolean);

                if (reorderedHalls.length !== originalHalls.length) {
                   throw new Error('Mismatch in hall IDs.');
                }
                icu.halls = reorderedHalls as Hall[];
                break;
            }
            default:
                throw new Error('Invalid action specified.');
        }
    } catch(e: any) {
        return { success: false, error: e.message };
    }
    
    revalidatePath(`/icus/${icuId}`, 'layout');
    
    const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = JSON.parse(JSON.stringify(icu));
    return { success: true, icu: secureIcu };
}


export async function getSummary(icuId: string) {
    const icu = getIcusRaw().find((i: ICU) => i.id === icuId);
    if (!icu) {
        return null;
    }
    const summary = {
        icuName: icu.name,
        halls: icu.halls?.map((hall: Hall) => ({
            hallName: hall.name,
            beds: hall.beds.map((bed: Bed) => {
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

    