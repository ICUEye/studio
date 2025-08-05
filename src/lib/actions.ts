
'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';

// --- Singleton In-Memory DB Setup ---

// This structure holds our in-memory database and a promise for its initialization.
const globalForDb = globalThis as unknown as {
  db: any;
  dbPromise: Promise<any> | null;
};

// This function ensures the database is loaded from db.json only once.
const getDb = () => {
  if (!globalForDb.dbPromise) {
    globalForDb.dbPromise = (async () => {
      try {
        const dbPath = path.join(process.cwd(), 'data', 'db.json');
        const dbJson = await fs.readFile(dbPath, 'utf-8');
        globalForDb.db = JSON.parse(dbJson);
        return globalForDb.db;
      } catch (error) {
        console.error("Failed to read or parse db.json, returning empty DB:", error);
        // Fallback to an empty structure if file doesn't exist or is corrupt
        return { icus: [], adminPassword: 'admin', nextId: 1, nextHallId: 1, nextBedId: 1 };
      }
    })();
  }
  return globalForDb.dbPromise;
};


// --- Atomic Update Wrapper ---

// A queue to serialize database operations, preventing race conditions.
let taskQueue = Promise.resolve();

/**
 * Ensures that any function that modifies the database does so in a serialized, atomic manner.
 * This prevents race conditions by chaining promises.
 * @param operation A function that receives the database object and performs modifications.
 * @returns The result of the operation.
 */
const performAtomicUpdate = async <T>(operation: (db: any) => Promise<T> | T): Promise<T> => {
  const task = async () => {
    // Wait for the DB to be fully initialized before proceeding.
    const db = await getDb();
    // Execute the operation and return its result.
    return await operation(db);
  };
  
  // Chain the new task to the queue and update the queue tail.
  taskQueue = taskQueue.then(task, task);
  return taskQueue;
};

// Functions to read data. They return a deep copy to prevent direct mutation of the in-memory db.
const getIcus = async () => performAtomicUpdate(db => JSON.parse(JSON.stringify(db.icus)));
const getAdminPassword = async () => performAtomicUpdate(db => db.adminPassword);

// --- Server Actions ---

export async function checkAdminPassword(formData: FormData): Promise<{success: boolean, error?: string}> {
    const password = formData.get('password') as string;
    if (password === await getAdminPassword()) {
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

    const icus = await getIcus();
    const icu = icus.find((i: ICU) => i.id === icuId);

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
    const icus = await getIcus();
    const icu = icus.find((i: ICU) => i.id === icuId);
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
  
  await performAtomicUpdate(db => {
    db.adminPassword = newPassword;
  });

  revalidatePath('/icus', 'layout');
  return { success: 'Password updated successfully' };
}

export async function getICUs(): Promise<Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[]> {
  const icus = await getIcus();
  return icus.map(({halls, peekPassword, editPassword, supervisorPassword, ...rest}: ICU) => rest);
}

export async function getICUById(id: string): Promise<{ icu?: ICU, error?: string }> {
    const icus = await getIcus();
    const icu = icus.find((icu: ICU) => icu.id === id);
    if (!icu) {
        return { error: 'ICU not found.' };
    }

    const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = icu;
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
  await performAtomicUpdate(db => {
    const newICU: ICU = {
      id: String(db.nextId++),
      name,
      peekPassword,
      editPassword,
      supervisorPassword,
      units: 'mg/dL', // Default units
      halls: [],
    };
    db.icus.push(newICU);
  });
  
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

  await performAtomicUpdate(db => {
      const icuIndex = db.icus.findIndex((icu: ICU) => icu.id === id);
      if (icuIndex === -1) {
        throw new Error('ICU not found.');
      }
      if (name) db.icus[icuIndex].name = name;
      if (peekPassword) db.icus[icuIndex].peekPassword = peekPassword;
      if (editPassword) db.icus[icuIndex].editPassword = editPassword;
      if (supervisorPassword) db.icus[icuIndex].supervisorPassword = supervisorPassword;
      if (units) db.icus[icuIndex].units = units;
  });

  revalidatePath('/icus');
  revalidatePath(`/icus/${id}`);
  return { success: true };
}

export async function deleteICU(id: string) {
    await performAtomicUpdate(db => {
        const icuIndex = db.icus.findIndex((icu: ICU) => icu.id === id);
        if (icuIndex === -1) {
            throw new Error('ICU not found.');
        }
        db.icus.splice(icuIndex, 1);
    });
    revalidatePath('/icus', 'layout');
    return { success: true };
}

export async function updatePatientDetails(icuId: string, bedId: string, patientData: Patient) {
    await performAtomicUpdate(db => {
        const icu = db.icus.find((i: ICU) => i.id === icuId);
        if (!icu) throw new Error('ICU not found.');

        const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
        if (!hall) throw new Error('Hall not found.');

        const bed = hall.beds.find((b: Bed) => b.id === bedId);
        if (!bed) throw new Error('Bed not found.');

        bed.patient = { ...bed.patient, ...patientData, lastUpdated: new Date().toISOString() };
        bed.isBooked = false;
        bed.isUnavailable = false;
    });

    revalidatePath(`/icus/${icuId}`);
    return { success: true };
}

export async function dischargePatient(icuId: string, bedId: string) {
    await performAtomicUpdate(db => {
        const icu = db.icus.find((i: ICU) => i.id === icuId);
        if (!icu) throw new Error('ICU not found.');

        const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
        if (!hall) throw new Error('Hall not found.');

        const bed = hall.beds.find((b: Bed) => b.id === bedId);
        if (!bed) throw new Error('Bed not found.');

        bed.patient = undefined;
    });
    
    revalidatePath(`/icus/${icuId}`);
    return { success: true };
}

export async function manageHallsAndBeds(
  icuId: string, 
  action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'update-bed-extra-status' | 'discharge-all-beds-in-hall' | 'reorder-halls', 
  payload: any
) {
    const result = await performAtomicUpdate(db => {
        const icu = db.icus.find((i: ICU) => i.id === icuId);
        if (!icu) {
            throw new Error('ICU not found.');
        };
        if (!icu.halls) icu.halls = [];

        switch(action) {
            case 'add-hall': {
                const newHall: Hall = { 
                    id: `h${db.nextHallId++}`, 
                    name: payload.name, 
                    beds: [{ id: `b${db.nextBedId++}`, name: '1', status: null }] 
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
                    const bedNumbers = hallForNewBed.beds.map(b => parseInt(b.name || '0')).filter(n => !isNaN(n));
                    const nextBedNumber = bedNumbers.length > 0 ? Math.max(...bedNumbers) + 1 : 1;
                    const newBed: Bed = { id: `b${db.nextBedId++}`, name: `${nextBedNumber}`, status: null };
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
        
        revalidatePath(`/icus/${icuId}`, 'layout');
        
        const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = icu;
        return { success: true, icu: JSON.parse(JSON.stringify(secureIcu)) };
    });

    return result;
}

export async function getSummary(icuId: string) {
    const icus = await getIcus();
    const icu = icus.find((i: ICU) => i.id === icuId);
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
