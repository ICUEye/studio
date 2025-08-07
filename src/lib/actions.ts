
'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed, SummaryData, Db } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';
import bcrypt from 'bcryptjs';
import { isPasswordStrong } from './utils';
import os from 'os';

// Path to the JSON file that will act as the database
// Use the /tmp directory for a writable location in production environments
const dbPath = path.join(os.tmpdir(), 'db.json');


// In-memory database instance (singleton)
let db: Db | null = null;

async function writeDb(data: Db): Promise<void> {
  try {
    await fs.writeFile(dbPath, JSON.stringify(data, null, 2), 'utf-8');
    db = data; // Keep the in-memory instance in sync
  } catch (error) {
    console.error("Failed to write to db.json:", error);
    // In a real app, you might have more sophisticated error handling or a fallback.
  }
}

/**
 * Initializes the database. If db.json exists, it reads from it.
 * If not, it creates it.
 */
async function initializeDb(): Promise<Db> {
  try {
    // Check if file exists first to avoid unnecessary read errors on first run.
    await fs.access(dbPath);
    const fileContent = await fs.readFile(dbPath, 'utf-8');
    db = JSON.parse(fileContent);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      // File doesn't exist, so create it with initial data.
      console.log('db.json not found in /tmp. Initializing with a default structure.');
      const initialData: Db = {
        icus: [],
        patients: [],
        adminPassword: await bcrypt.hash('Saja@My#Only1Love', 10), // Default strong admin password
        nextIcuId: 1,
        nextHallId: 1,
        nextBedId: 1,
      };
      await writeDb(initialData);
      db = initialData;
    } else {
      // Another error occurred (e.g., parsing error, permissions)
      console.error("Error reading or initializing db.json:", error);
      throw error; // Rethrow for visibility
    }
  }
  return db!;
}

/**
 * Returns a singleton instance of the database.
 * If it doesn't exist, it's initialized.
 */
async function getDb(): Promise<Db> {
  if (!db) {
    await initializeDb();
  }
  return db!;
}


// --- Server Actions ---

export async function checkAdminPassword(formData: FormData): Promise<{success: boolean, error?: string}> {
    const password = formData.get('password') as string;
    const currentDb = await getDb();
    if (!currentDb.adminPassword) {
      return { success: false, error: 'Admin password not set.' };
    }
    const isMatch = await bcrypt.compare(password, currentDb.adminPassword);
    if (isMatch) {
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
    
    const currentDb = await getDb();
    const icu = currentDb.icus.find((i: ICU) => i.id === icuId);

    if (!icu) {
        return { success: false, error: 'ICU not found.' };
    }

    if (icu.editPassword && await bcrypt.compare(password, icu.editPassword)) {
        return { success: true, redirectUrl: `/icus/${icu.id}?access=edit` };
    }
    if (icu.peekPassword && await bcrypt.compare(password, icu.peekPassword)) {
        return { success: true, redirectUrl: `/icus/${icu.id}?access=view` };
    }
    
    return { success: false, error: 'Incorrect password.' };
}

export async function authenticateSupervisor(icuId: string, password: string): Promise<{ success: boolean; error?: string; }> {
    const currentDb = await getDb();
    const icu = currentDb.icus.find((i: ICU) => i.id === icuId);
    if (!icu) {
        return { success: false, error: 'ICU not found.' };
    }
    if (!icu.supervisorPassword) {
        return { success: false, error: 'Supervisor password not set.' };
    }
    const isMatch = await bcrypt.compare(password, icu.supervisorPassword);
    if (isMatch) {
        return { success: true };
    }
    return { success: false, error: 'Incorrect password.' };
}

export async function updateAdminPassword(formData: FormData): Promise<ManagePasswordState> {
    const currentPassword = formData.get('currentPassword') as string;
    const newPassword = formData.get('newPassword') as string;
    
    if (!currentPassword) {
        return { error: 'Current password is required.' };
    }

    const { strong, message } = isPasswordStrong(newPassword);
    if (!strong) {
        return { error: message };
    }
    
    const currentDb = await getDb();

    if (!currentDb.adminPassword) {
        return { error: 'Admin password not set.' };
    }

    const isMatch = await bcrypt.compare(currentPassword, currentDb.adminPassword);
    if (!isMatch) {
        return { error: 'Incorrect current password.' };
    }

    currentDb.adminPassword = await bcrypt.hash(newPassword, 10);
    await writeDb(currentDb);
    
    revalidatePath('/icus', 'layout');
    return { success: 'Password updated successfully' };
}

export async function getICUs(): Promise<Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[]> {
    const currentDb = await getDb();
    const icus = currentDb.icus;
    // Return a deep copy to prevent mutation of sensitive fields on the client
    const safeIcus = JSON.parse(JSON.stringify(icus));
    return safeIcus.map(({halls, peekPassword, editPassword, supervisorPassword, ...rest}: ICU) => rest);
}

export async function getICUById(id: string): Promise<{ icu?: ICU, error?: string }> {
    const currentDb = await getDb();
    const icu = currentDb.icus.find((i: ICU) => i.id === id);
    if (!icu) {
        return { error: 'ICU not found.' };
    }
    
    // Deep copy to avoid mutating the cached db object
    const icuCopy: ICU = JSON.parse(JSON.stringify(icu));

    // "Join" patient data into the bed objects
    if (icuCopy.halls) {
        for (const hall of icuCopy.halls) {
            for (const bed of hall.beds) {
                if (bed.patientId) {
                    const patient = currentDb.patients.find(p => p.id === bed.patientId);
                    if (patient) {
                        bed.patient = patient;
                    }
                }
            }
        }
    }
    
    const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = icuCopy;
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
    
    const passwords = [
        { name: 'Peek Password', value: peekPassword },
        { name: 'Edit Password', value: editPassword },
        { name: 'Supervisor Password', value: supervisorPassword }
    ];

    for (const p of passwords) {
        const { strong, message } = isPasswordStrong(p.value);
        if (!strong) {
            return { error: `${p.name}: ${message}` };
        }
    }

    const currentDb = await getDb();
    const newICU: ICU = {
        id: String(currentDb.nextIcuId++),
        name,
        peekPassword: await bcrypt.hash(peekPassword, 10),
        editPassword: await bcrypt.hash(editPassword, 10),
        supervisorPassword: await bcrypt.hash(supervisorPassword, 10),
        units: 'mg/dL', // Default units
        halls: [],
    };
    currentDb.icus.push(newICU);
    await writeDb(currentDb);
    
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
    
    const currentDb = await getDb();
    const icuIndex = currentDb.icus.findIndex((icu: ICU) => icu.id === id);
    if (icuIndex === -1) {
        return { error: 'ICU not found.' };
    }

    const passwordsToUpdate = [
        { name: 'Peek Password', value: peekPassword },
        { name: 'Edit Password', value: editPassword },
        { name: 'Supervisor Password', value: supervisorPassword }
    ];

    for (const p of passwordsToUpdate) {
        if (p.value) { // Only validate if a new password is provided
            const { strong, message } = isPasswordStrong(p.value);
            if (!strong) {
                return { error: `${p.name}: ${message}` };
            }
        }
    }

    const icuToUpdate = currentDb.icus[icuIndex];
    if (name) icuToUpdate.name = name;
    if (peekPassword) icuToUpdate.peekPassword = await bcrypt.hash(peekPassword, 10);
    if (editPassword) icuToUpdate.editPassword = await bcrypt.hash(editPassword, 10);
    if (supervisorPassword) icuToUpdate.supervisorPassword = await bcrypt.hash(supervisorPassword, 10);
    if (units) icuToUpdate.units = units;

    await writeDb(currentDb);
    revalidatePath('/icus');
    revalidatePath(`/icus/${id}`);
    return { success: true };
}

export async function deleteICU(id: string) {
    const currentDb = await getDb();
    const icuIndex = currentDb.icus.findIndex((icu: ICU) => icu.id === id);
    if (icuIndex === -1) {
        return { error: 'ICU not found.' };
    }
    currentDb.icus.splice(icuIndex, 1);
    await writeDb(currentDb);
    
    revalidatePath('/icus', 'layout');
    return { success: true };
}

export async function updatePatientDetails(patientData: Partial<Patient> & { id: string }): Promise<{success: boolean, error?: string, patient?: Patient}> {
    const currentDb = await getDb();
    
    const patientIndex = currentDb.patients.findIndex(p => p.id === patientData.id);
    if (patientIndex === -1) {
        return { error: "Patient not found." };
    }

    currentDb.patients[patientIndex] = { 
        ...currentDb.patients[patientIndex], 
        ...patientData, 
        lastUpdated: new Date().toISOString() 
    };
    
    await writeDb(currentDb);
    revalidatePath('/icus/*');
    return { success: true, patient: currentDb.patients[patientIndex] };
}

export async function admitPatient(icuId: string, bedId: string, patientData: Patient): Promise<{success: boolean, error?: string}> {
    const currentDb = await getDb();
    const icu = currentDb.icus.find((i: ICU) => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };

    const bed = icu.halls?.flatMap(h => h.beds).find(b => b.id === bedId);
    if (!bed) return { error: 'Bed not found.' };

    if (!patientData.name || !patientData.id || !patientData.admissionDate || !patientData.diagnosis || !patientData.age || !patientData.icuFellow) {
        return { error: "Patient Name, ID, Admission Date, Diagnosis, Age, and ICU Fellow are required."};
    }
     if (!/^\d*$/.test(patientData.id)) {
        return { error: "Patient ID must contain only digits."};
    }

    if (currentDb.patients.some(p => p.id === patientData.id)) {
        return { error: 'A patient with this ID already exists.' };
    }
    
    const newPatient: Patient = { 
        ...patientData, 
        lastUpdated: new Date().toISOString(),
    };
    currentDb.patients.push(newPatient);

    bed.patientId = newPatient.id;
    bed.isBooked = false;
    bed.isUnavailable = false;

    await writeDb(currentDb);
    revalidatePath(`/icus/${icuId}`);
    return { success: true };
}


export async function dischargePatient(icuId: string, bedId: string) {
    const currentDb = await getDb();
    const icu = currentDb.icus.find((i: ICU) => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };

    const bed = icu.halls?.flatMap((h: Hall) => h.beds).find((b: Bed) => b.id === bedId);
    if (!bed) return { error: 'Bed not found.' };

    bed.patientId = null;
    
    await writeDb(currentDb);
    revalidatePath(`/icus/${icuId}`);
    return { success: true };
}

export async function manageHallsAndBeds(
  icuId: string, 
  action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'update-bed-extra-status' | 'discharge-all-beds-in-hall' | 'reorder-halls', 
  payload: any
): Promise<{ success: boolean, icu?: ICU, error?: string}> {
    const currentDb = await getDb();
    const icuIndex = currentDb.icus.findIndex((i: ICU) => i.id === icuId);
    if (icuIndex === -1) {
        return { success: false, error: 'ICU not found.'};
    };
    
    const icu = currentDb.icus[icuIndex];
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
                    hall.beds.forEach((bed: Bed) => bed.patientId = null);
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
        
    await writeDb(currentDb);
    revalidatePath(`/icus/${icuId}`, 'layout');
    
    // We can't return the joined icu object here easily, so we just return success
    // The client will refetch the full data.
    return { success: true, icu: currentDb.icus[icuIndex] };
}


export async function getSummary(icuId: string): Promise<SummaryData | null> {
    const currentDb = await getDb();
    const icu = currentDb.icus.find((i: ICU) => i.id === icuId);
    if (!icu) {
        return null;
    }
    const summary: SummaryData = {
        icuName: icu.name,
        halls: icu.halls?.map((hall: Hall) => ({
            hallName: hall.name,
            beds: hall.beds.map((bed: Bed) => {
                 if (!bed.patientId) {
                    const status = bed.isBooked ? 'Booked' : bed.isUnavailable ? 'Unavailable' : 'Empty';
                    return {
                        bedName: bed.name,
                        status: status
                    };
                }
                const p = currentDb.patients.find(p => p.id === bed.patientId);
                if (!p) {
                     return {
                        bedName: bed.name,
                        status: 'Occupied (Patient data not found)'
                    };
                }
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
        })) || []
    }
    return summary;
}

    