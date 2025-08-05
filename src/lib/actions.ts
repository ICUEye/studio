
'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';

const dataDir = '/data';
const dbPath = path.join(dataDir, 'db.json');

const initialData = {
  icus: [],
  adminPassword: 'Saja',
  nextId: 1,
  nextHallId: 1,
  nextBedId: 1,
};

async function readData() {
    try {
        await fs.access(dataDir);
    } catch (error) {
        await fs.mkdir(dataDir, { recursive: true });
    }

    try {
        const data = await fs.readFile(dbPath, 'utf-8');
        return data.trim() ? JSON.parse(data) : initialData;
    } catch (error) {
        // If db.json doesn't exist, check for backups
        try {
            const backups = (await fs.readdir(dataDir))
                .filter(file => file.startsWith('db.json') && file.endsWith('.bak'))
                .sort()
                .reverse();
            if (backups.length > 0) {
                console.log(`Restoring from backup: ${backups[0]}`);
                const backupData = await fs.readFile(path.join(dataDir, backups[0]), 'utf-8');
                const parsedBackup = JSON.parse(backupData);
                await fs.writeFile(dbPath, JSON.stringify(parsedBackup, null, 2));
                return parsedBackup;
            }
        } catch (backupError) {
            console.error("Failed to restore from backup", backupError);
        }
        // If no file and no backups, create a new one
        await fs.writeFile(dbPath, JSON.stringify(initialData, null, 2));
        return initialData;
    }
}


async function writeData(data: any) {
    try {
        await fs.access(dbPath);
        const timestamp = new Date().toISOString().replace(/:/g, '-');
        const backupPath = path.join(dataDir, `db.json.${timestamp}.bak`);
        await fs.copyFile(dbPath, backupPath);

        // Keep only the last 5 backups
        const allBackups = (await fs.readdir(dataDir))
            .filter(file => file.startsWith('db.json') && file.endsWith('.bak'))
            .sort()
            .reverse();
        
        if (allBackups.length > 5) {
            for (let i = 5; i < allBackups.length; i++) {
                await fs.unlink(path.join(dataDir, allBackups[i]));
            }
        }

    } catch (error) {
        // No existing db file to back up, which is fine.
    }
    await fs.writeFile(dbPath, JSON.stringify(data, null, 2));
}

// Wrapper to ensure atomic read-modify-write operations
async function performAtomicUpdate(updateFn: (data: any) => any | Promise<any>) {
  const data = await readData();
  const result = await updateFn(data);
  // Only write if the update function did not explicitly return a 'doNotWrite' flag
  if (result !== 'doNotWrite') {
    await writeData(data);
  }
  return result;
}


export async function checkAdminPassword(formData: FormData): Promise<{success: boolean, error?: string}> {
    const password = formData.get('password') as string;
    const data = await readData();
    if (password === data.adminPassword) {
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

    const data = await readData();
    const icu = data.icus.find((i: ICU) => i.id === icuId);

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
    const data = await readData();
    const icu = data.icus.find((i: ICU) => i.id === icuId);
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
  
  await performAtomicUpdate(data => {
    data.adminPassword = newPassword;
  });

  revalidatePath('/icus', 'layout');
  return { success: 'Password updated successfully' };
}

export async function getICUs(): Promise<Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[]> {
  const data = await readData();
  return JSON.parse(JSON.stringify(data.icus.map(({halls, peekPassword, editPassword, supervisorPassword, ...rest}: ICU) => rest)));
}

export async function getICUById(id: string): Promise<{ icu?: ICU, error?: string }> {
    const data = await readData();
    const icu = data.icus.find((icu: ICU) => icu.id === id);
    if (!icu) {
        return { error: 'ICU not found.' };
    }

    const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = icu;
    return { icu: JSON.parse(JSON.stringify(secureIcu)) };
}

export async function addICU(formData: FormData) {
  const name = formData.get('name') as string;
  const peekPassword = formData.get('peekPassword') as string;
  const editPassword = formData.get('editPassword') as string;
  const supervisorPassword = formData.get('supervisorPassword') as string;

  if (!name || !peekPassword || !editPassword || !supervisorPassword) {
    return { error: 'All fields are required.' };
  }

  await performAtomicUpdate(data => {
      const newICU: ICU = {
        id: String(data.nextId++),
        name,
        peekPassword,
        editPassword,
        supervisorPassword,
        units: 'mg/dL', // Default units
        halls: [],
      };
      data.icus.push(newICU);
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

  const result = await performAtomicUpdate(data => {
      const icuIndex = data.icus.findIndex((icu: ICU) => icu.id === id);
      if (icuIndex === -1) {
        return { error: 'ICU not found.' };
      }
      if (name) data.icus[icuIndex].name = name;
      if (peekPassword) data.icus[icuIndex].peekPassword = peekPassword;
      if (editPassword) data.icus[icuIndex].editPassword = editPassword;
      if (supervisorPassword) data.icus[icuIndex].supervisorPassword = supervisorPassword;
      if (units) data.icus[icuIndex].units = units;
      return { success: true };
  });

  if (result.success) {
    revalidatePath('/icus');
    revalidatePath(`/icus/${id}`);
  }
  return result;
}

export async function deleteICU(id: string) {
  const result = await performAtomicUpdate(data => {
      const icuIndex = data.icus.findIndex((icu: ICU) => icu.id === id);
      if (icuIndex === -1) {
        return { error: 'ICU not found.' };
      }
      data.icus.splice(icuIndex, 1);
      return { success: true };
  });

  if (result.success) {
    revalidatePath('/icus', 'layout');
  }
  return result;
}

export async function updatePatientDetails(icuId: string, bedId: string, patientData: Patient) {
    const result = await performAtomicUpdate(data => {
        const icu = data.icus.find((i: ICU) => i.id === icuId);
        if (!icu) return { error: 'ICU not found.' };

        const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
        if (!hall) return { error: 'Hall not found.' };

        const bed = hall.beds.find((b: Bed) => b.id === bedId);
        if (!bed) return { error: 'Bed not found.' };

        bed.patient = { ...bed.patient, ...patientData, lastUpdated: new Date().toISOString() };
        bed.isBooked = false;
        bed.isUnavailable = false;

        return { success: true };
    });

    if (result.success) {
        revalidatePath(`/icus/${icuId}`);
    }
    return result;
}

export async function dischargePatient(icuId: string, bedId: string) {
    const result = await performAtomicUpdate(data => {
        const icu = data.icus.find((i: ICU) => i.id === icuId);
        if (!icu) return { error: 'ICU not found.' };

        const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
        if (!hall) return { error: 'Hall not found.' };

        const bed = hall.beds.find((b: Bed) => b.id === bedId);
        if (!bed) return { error: 'Bed not found.' };

        bed.patient = undefined;
        return { success: true };
    });
    
    if (result.success) {
        revalidatePath(`/icus/${icuId}`);
    }
    return result;
}


export async function manageHallsAndBeds(
  icuId: string, 
  action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'update-bed-extra-status' | 'discharge-all-beds-in-hall' | 'reorder-halls', 
  payload: any
) {
    let finalResult: { success: boolean, error?: string, icu?: ICU } = { success: false, error: 'Invalid action.' };
    
    await performAtomicUpdate(data => {
        const icu = data.icus.find((i: ICU) => i.id === icuId);
        if (!icu) {
            finalResult = { error: 'ICU not found.', success: false };
            return;
        };
        if (!icu.halls) icu.halls = [];

        switch(action) {
            case 'add-hall': {
                const newHall: Hall = { 
                    id: `h${data.nextHallId++}`, 
                    name: payload.name, 
                    beds: [{ id: `b${data.nextBedId++}`, name: '1', status: null }] 
                };
                icu.halls.push(newHall);
                break;
            }

            case 'delete-hall':
                icu.halls = icu.halls.filter((h: Hall) => h.id !== payload.hallId);
                break;

            case 'rename-hall':
                const hallToRename = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallToRename) hallToRename.name = payload.newName;
                else finalResult = { error: 'Hall not found.', success: false };
                break;

            case 'add-bed':
                const hallForNewBed = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallForNewBed) {
                    const bedNumbers = hallForNewBed.beds.map(b => parseInt(b.name || '0')).filter(n => !isNaN(n));
                    const nextBedNumber = bedNumbers.length > 0 ? Math.max(...bedNumbers) + 1 : 1;
                    const newBed: Bed = { id: `b${data.nextBedId++}`, name: `${nextBedNumber}`, status: null };
                    hallForNewBed.beds.push(newBed);
                } else finalResult = { error: 'Hall not found.', success: false };
                break;
            
            case 'delete-bed':
                 const hallForBedDeletion = icu.halls.find((h: Hall) => h.id === payload.hallId);
                 if (hallForBedDeletion) hallForBedDeletion.beds = hallForBedDeletion.beds.filter((b: Bed) => b.id !== payload.bedId);
                 else finalResult = { error: 'Hall not found.', success: false };
                 break;

            case 'update-bed-status':
                const hallForBedStatus = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallForBedStatus) {
                    const bedToUpdate = hallForBedStatus.beds.find((b: Bed) => b.id === payload.bedId);
                    if (bedToUpdate) bedToUpdate.status = payload.status;
                    else finalResult = { error: 'Bed not found.', success: false };
                } else finalResult = { error: 'Hall not found.', success: false };
                break;
            
            case 'rename-bed': {
                const hallToFind = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallToFind) {
                    const bedToRename = hallToFind.beds.find((b: Bed) => b.id === payload.bedId);
                    const isNameTaken = hallToFind.beds.some(b => b.name === payload.newName && b.id !== payload.bedId);

                    if (isNameTaken) {
                        finalResult = { error: `Bed name "${payload.newName}" is already in use in this hall.`, success: false };
                        return; // Prevent write
                    }
                    if (bedToRename) bedToRename.name = payload.newName;
                    else finalResult = { error: 'Bed not found.', success: false };
                } else finalResult = { error: 'Hall not found.', success: false };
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
                    } else finalResult = { error: 'Bed not found.', success: false };
                } else finalResult = { error: 'Hall not found.', success: false };
                break;
            }

            case 'discharge-all-beds-in-hall': {
                const { hallId } = payload;
                const hall = icu.halls.find((h: Hall) => h.id === hallId);
                if (hall) {
                    hall.beds.forEach((bed: Bed) => bed.patient = undefined);
                } else finalResult = { error: 'Hall not found.', success: false };
                break;
            }

            case 'reorder-halls': {
                const { hallIds } = payload;
                if (!Array.isArray(hallIds)) {
                     finalResult = { error: 'Invalid hall IDs provided.', success: false };
                     break;
                }
                const originalHalls = [...icu.halls];
                const reorderedHalls = hallIds
                    .map((id: string) => originalHalls.find((h: Hall) => h.id === id))
                    .filter(Boolean);

                if (reorderedHalls.length !== originalHalls.length) {
                    finalResult = { error: 'Mismatch in hall IDs.', success: false };
                } else {
                    icu.halls = reorderedHalls as Hall[];
                }
                break;
            }
            default:
                return; // Do nothing if action is not matched
        }
        
        // If we haven't set an error, assume success and get the updated ICU state
        if (!finalResult.error) {
            const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = icu;
            finalResult = { success: true, icu: JSON.parse(JSON.stringify(secureIcu)) };
        }
    });

    if (finalResult.success) {
        revalidatePath(`/icus/${icuId}`, 'layout');
    }

    return finalResult;
}

export async function getSummary(icuId: string) {
    const data = await performAtomicUpdate(data => data); // Read data atomically
    const icu = data.icus.find((i: ICU) => i.id === icuId);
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

