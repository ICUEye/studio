
'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import initialDb from '../../data/db.json';

// This is a simple in-memory store.
// A real app would use a database.
type Db = {
  icus: ICU[];
  adminPassword: string;
  nextId: number;
  nextHallId: number;
  nextBedId: number;
};

// --- Singleton In-Memory DB Setup ---
let db: Db | null = null;

// The queue of operations to be performed on the database.
const operationQueue: (() => Promise<any>)[] = [];
let isProcessingQueue = false;

// Function to process the queue of database operations.
async function processQueue() {
    if (isProcessingQueue) return;
    isProcessingQueue = true;

    while (operationQueue.length > 0) {
        const operation = operationQueue.shift();
        if (operation) {
            try {
                await operation();
            } catch (error) {
                console.error("Error processing operation:", error);
                // Decide on error handling strategy, e.g., retry, log, etc.
            }
        }
    }
    isProcessingQueue = false;
}


// Function to add an operation to the queue.
function enqueueOperation<T>(operation: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        operationQueue.push(() => operation().then(resolve).catch(reject));
        if (!isProcessingQueue) {
            processQueue();
        }
    });
}


// Function to initialize or reset the database from the imported JSON
function getDb(): Db {
  if (!db) {
    console.log('Initializing in-memory database from db.json');
    // Deep copy to avoid modifying the original imported object
    db = JSON.parse(JSON.stringify(initialDb));
  }
  return db;
}

// Ensure the DB is initialized on first load
getDb();

// --- Server Actions ---

export async function checkAdminPassword(formData: FormData): Promise<{success: boolean, error?: string}> {
    return enqueueOperation(async () => {
        const password = formData.get('password') as string;
        if (password === getDb().adminPassword) {
            return { success: true };
        }
        return { success: false, error: 'Incorrect password. Please try again.' };
    });
}

export async function authenticateICU(formData: FormData): Promise<{ success: boolean; error?: string; redirectUrl?: string }> {
    return enqueueOperation(async () => {
        const icuId = formData.get('icuId') as string;
        const password = formData.get('password') as string;
        
        if (!icuId || !password) {
            return { success: false, error: 'ICU ID and password are required.' };
        }

        const icu = getDb().icus.find((i: ICU) => i.id === icuId);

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
    });
}

export async function authenticateSupervisor(icuId: string, password: string): Promise<{ success: boolean; error?: string; }> {
     return enqueueOperation(async () => {
        const icu = getDb().icus.find((i: ICU) => i.id === icuId);
        if (!icu) {
            return { success: false, error: 'ICU not found.' };
        }
        if (password === icu.supervisorPassword) {
            return { success: true };
        }
        return { success: false, error: 'Incorrect password.' };
    });
}

export async function updateAdminPassword(formData: FormData): Promise<ManagePasswordState> {
  return enqueueOperation(async () => {
    const newPassword = formData.get('newPassword') as string;
    
    if (!newPassword) {
        return { error: 'New password cannot be empty.' };
    }
    
    getDb().adminPassword = newPassword;

    revalidatePath('/icus', 'layout');
    return { success: 'Password updated successfully' };
  });
}

export async function getICUs(): Promise<Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[]> {
  return enqueueOperation(async () => {
    const icus = getDb().icus;
    // Return a deep copy to prevent mutation of sensitive fields on the client
    const safeIcus = JSON.parse(JSON.stringify(icus));
    return safeIcus.map(({halls, peekPassword, editPassword, supervisorPassword, ...rest}: ICU) => rest);
  });
}

export async function getICUById(id: string): Promise<{ icu?: ICU, error?: string }> {
    return enqueueOperation(async () => {
        const icu = getDb().icus.find((icu: ICU) => icu.id === id);
        if (!icu) {
            return { error: 'ICU not found.' };
        }
        // Return a deep copy to prevent mutation of sensitive fields on the client
        const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = JSON.parse(JSON.stringify(icu));
        return { icu: secureIcu };
    });
}

export async function addICU(formData: FormData) {
  return enqueueOperation(async () => {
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
  });
}

export async function updateICU(formData: FormData) {
 return enqueueOperation(async () => {
    const id = formData.get('id') as string;
    const name = formData.get('name') as string;
    const peekPassword = formData.get('peekPassword') as string;
    const editPassword = formData.get('editPassword') as string;
    const supervisorPassword = formData.get('supervisorPassword') as string;
    const units = formData.get('units') as 'mg/dL' | 'µmol/L' | undefined;

    const icuIndex = getDb().icus.findIndex((icu: ICU) => icu.id === id);
    if (icuIndex === -1) {
        return { error: 'ICU not found.' };
    }
    const icuToUpdate = getDb().icus[icuIndex];
    if (name) icuToUpdate.name = name;
    if (peekPassword) icuToUpdate.peekPassword = peekPassword;
    if (editPassword) icuToUpdate.editPassword = editPassword;
    if (supervisorPassword) icuToUpdate.supervisorPassword = supervisorPassword;
    if (units) icuToUpdate.units = units;

    revalidatePath('/icus');
    revalidatePath(`/icus/${id}`);
    return { success: true };
 });
}

export async function deleteICU(id: string) {
    return enqueueOperation(async () => {
        const currentDb = getDb();
        const icuIndex = currentDb.icus.findIndex((icu: ICU) => icu.id === id);
        if (icuIndex === -1) {
            return { error: 'ICU not found.' };
        }
        currentDb.icus.splice(icuIndex, 1);
        
        revalidatePath('/icus', 'layout');
        return { success: true };
    });
}

export async function updatePatientDetails(icuId: string, bedId: string, patientData: Patient) {
    return enqueueOperation(async () => {
        const icu = getDb().icus.find((i: ICU) => i.id === icuId);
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
    });
}

export async function dischargePatient(icuId: string, bedId: string) {
    return enqueueOperation(async () => {
        const icu = getDb().icus.find((i: ICU) => i.id === icuId);
        if (!icu) return { error: 'ICU not found.' };

        const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
        if (!hall) return { error: 'Hall not found.' };

        const bed = hall.beds.find((b: Bed) => b.id === bedId);
        if (!bed) return { error: 'Bed not found.' };

        bed.patient = undefined;
        
        revalidatePath(`/icus/${icuId}`);
        return { success: true };
    });
}

export async function manageHallsAndBeds(
  icuId: string, 
  action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'update-bed-extra-status' | 'discharge-all-beds-in-hall' | 'reorder-halls', 
  payload: any
): Promise<{ success: boolean, icu?: ICU, error?: string}> {
    return enqueueOperation(async () => {
        const currentDb = getDb();
        const icu = currentDb.icus.find((i: ICU) => i.id === icuId);
        if (!icu) {
            return { success: false, error: 'ICU not found.'};
        };
        if (!icu.halls) icu.halls = [];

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
                        const bedNumbers = hallForNewBed.beds.map(b => parseInt(b.name || '0')).filter(n => !isNaN(n));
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
                        .filter((h): h is Hall => !!h);

                    if (reorderedHalls.length !== originalHalls.length) {
                       throw new Error('Mismatch in hall IDs.');
                    }
                    icu.halls = reorderedHalls;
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
    });
}


export async function getSummary(icuId: string) {
    return enqueueOperation(async () => {
        const icu = getDb().icus.find((i: ICU) => i.id === icuId);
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
    });
}
