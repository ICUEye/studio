
'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';

// Path to the JSON file that will act as our database.
// Storing it in /data ensures it persists across deployments.
const dataDir = '/data';
const dbPath = path.join(dataDir, 'db.json');


// Default initial data structure
const initialData = {
  icus: [
    { 
      id: '1', 
      name: 'General ICU', 
      peekPassword: 'P', 
      editPassword: 'E',
      supervisorPassword: 'S',
      units: 'mg/dL',
      halls: [
          { 
              id: 'h1', 
              name: 'Hall A', 
              beds: [
                  { id: 'b1', name: '1', patient: { id: '1234567890', name: 'John Doe', age: 65, admissionDate: '2024-07-20T10:00:00Z', lastUpdated: '2024-07-20T10:00:00Z', gender: 'Male', vasopressors: 'Norepinephrine', anticoagulant: '', isolationRequired: true, canBeTransferred: false, feeding: 'NG Tube', sofaScore: 12, apacheScore: 28, diagnosis: 'Pneumonia' }, status: 'Isolation' },
                  { id: 'b2', name: '2', patient: { id: '2345678901', name: 'Jane Smith', age: 48, admissionDate: '2024-07-10T15:30:00Z', lastUpdated: '2024-07-24T10:00:00Z', gender: 'Female', oxygenationType: ['Ventilator'], canBeTransferred: true, feeding: 'IV', sofaScore: 8, apacheScore: 22, diagnosis: 'Sepsis', intubationDate: '2024-07-11T00:00:00Z' }, status: 'CPR' },
                  { id: 'b3', name: '3', status: null, isBooked: false, isUnavailable: false }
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
      units: 'mg/dL',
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
    { id: '3', name: 'Neurological ICU', peekPassword: 'peek', editPassword: 'edit', supervisorPassword: 'supervisor3', units: 'mg/dL', halls: [] },
  ],
  adminPassword: 'Saja',
  nextId: 4,
  nextHallId: 4,
  nextBedId: 8,
};

async function readData() {
    try {
        await fs.access(dataDir);
    } catch (error) {
        // If the directory doesn't exist, create it.
        await fs.mkdir(dataDir, { recursive: true });
    }

    try {
        await fs.access(dbPath);
        const data = await fs.readFile(dbPath, 'utf-8');
        if (data.trim() === '') {
            return initialData;
        }
        return JSON.parse(data);
    } catch (error) {
        // File doesn't exist, try to restore from backup
        const backups = (await fs.readdir(dataDir)).filter(f => f.startsWith('db.json.') && f.endsWith('.bak'));
        if (backups.length > 0) {
            // Sort backups by date to find the latest one
            backups.sort().reverse();
            const latestBackup = backups[0];
            const backupPath = path.join(dataDir, latestBackup);
            console.log(`Restoring from backup: ${latestBackup}`);
            const backupData = await fs.readFile(backupPath, 'utf-8');
            await fs.writeFile(dbPath, backupData); // Restore for next time
            return JSON.parse(backupData);
        }
        
        // No primary file, no backups, so create a new one with initial data
        await fs.writeFile(dbPath, JSON.stringify(initialData, null, 2));
        return initialData;
    }
}

async function writeData(data: any) {
    // Backup the current db.json before writing new data
    try {
        await fs.access(dbPath);
        const timestamp = new Date().toISOString().replace(/:/g, '-');
        const backupPath = path.join(dataDir, `db.json.${timestamp}.bak`);
        await fs.copyFile(dbPath, backupPath);
    } catch (error) {
        // If db.json doesn't exist, no need to back it up.
    }
    
    await fs.writeFile(dbPath, JSON.stringify(data, null, 2));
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

    let accessLevel: 'view' | 'edit' | null = null;
    if (password === icu.peekPassword) {
        accessLevel = 'view';
    } else if (password === icu.editPassword) {
        accessLevel = 'edit';
    }

    if (accessLevel) {
        return { success: true, redirectUrl: `/icus/${icu.id}?access=${accessLevel}` };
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
  
  const data = await readData();
  data.adminPassword = newPassword;
  await writeData(data);

  revalidatePath('/icus', 'layout');

  return { success: 'Password updated successfully' };
}

export async function getICUs(): Promise<Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[]> {
  const data = await readData();
  // Using JSON.parse(JSON.stringify(...)) for a deep clone to avoid sending sensitive data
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

  const data = await readData();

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
  await writeData(data);
  revalidatePath('/icus', 'layout');
  return { success: true };
}

export async function updateICU(formData: FormData) {
  const id = formData.get('id') as string;
  const name = formData.get('name') as string;
  const peekPassword = formData.get('peekPassword') as string;
  const editPassword = formData.get('editPassword') as string;
  const supervisorPassword = formData.get('supervisorPassword') as string;
  const units = formData.get('units') as 'mg/dL' | 'µmol/L';

  const data = await readData();
  const icuIndex = data.icus.findIndex((icu: ICU) => icu.id === id);

  if (icuIndex === -1) {
    return { error: 'ICU not found.' };
  }

  if (name) data.icus[icuIndex].name = name;
  if (peekPassword) data.icus[icuIndex].peekPassword = peekPassword;
  if (editPassword) data.icus[icuIndex].editPassword = editPassword;
  if (supervisorPassword) data.icus[icuIndex].supervisorPassword = supervisorPassword;
  if (units) data.icus[icuIndex].units = units;
  
  await writeData(data);
  revalidatePath('/icus');
  revalidatePath(`/icus/${id}`);
  return { success: true };
}

export async function deleteICU(id: string) {
  const data = await readData();
  const icuIndex = data.icus.findIndex((icu: ICU) => icu.id === id);

  if (icuIndex === -1) {
    return { error: 'ICU not found.' };
  }

  data.icus.splice(icuIndex, 1);
  await writeData(data);
  revalidatePath('/icus', 'layout');
  return { success: true };
}

export async function updatePatientDetails(icuId: string, bedId: string, patientData: Patient) {
    const data = await readData();
    const icu = data.icus.find((i: ICU) => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };

    const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
    if (!hall) return { error: 'Hall not found.' };

    const bed = hall.beds.find((b: Bed) => b.id === bedId);
    if (!bed) return { error: 'Bed not found.' };

    bed.patient = { ...bed.patient, ...patientData, lastUpdated: new Date().toISOString() };
    bed.isBooked = false; // When patient is added, it's no longer booked
    bed.isUnavailable = false; // Or unavailable

    await writeData(data);
    revalidatePath(`/icus/${icuId}`);

    return { success: true };
}

export async function dischargePatient(icuId: string, bedId: string) {
    const data = await readData();
    const icu = data.icus.find((i: ICU) => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };

    const hall = icu.halls?.find((h: Hall) => h.beds.some(b => b.id === bedId));
    if (!hall) return { error: 'Hall not found.' };

    const bed = hall.beds.find((b: Bed) => b.id === bedId);
    if (!bed) return { error: 'Bed not found.' };

    bed.patient = undefined;
    
    await writeData(data);
    revalidatePath(`/icus/${icuId}`);
    return { success: true };
}


export async function manageHallsAndBeds(
  icuId: string, 
  action: 'add-hall' | 'delete-hall' | 'rename-hall' | 'add-bed' | 'delete-bed' | 'update-bed-status' | 'rename-bed' | 'update-bed-extra-status' | 'discharge-all-beds-in-hall' | 'reorder-halls', 
  payload: any
) {
    const data = await readData();
    const icu = data.icus.find((i: ICU) => i.id === icuId);
    if (!icu) return { error: 'ICU not found.' };
    if (!icu.halls) icu.halls = [];

    switch(action) {
        case 'add-hall': {
            const newHall: Hall = { 
                id: `h${data.nextHallId++}`, 
                name: payload.name, 
                beds: [{ id: `b${data.nextBedId++}`, name: '1', status: null }] 
            };
            icu.halls.push(newHall);
            await writeData(data);
            const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = icu;
            revalidatePath(`/icus/${icuId}`);
            return { success: true, icu: JSON.parse(JSON.stringify(secureIcu)) };
        }

        case 'delete-hall':
            icu.halls = icu.halls.filter((h: Hall) => h.id !== payload.hallId);
            await writeData(data);
            revalidatePath(`/icus/${icuId}`);
            return { success: true };

        case 'rename-hall':
            const hallToRename = icu.halls.find((h: Hall) => h.id === payload.hallId);
            if (hallToRename) {
                hallToRename.name = payload.newName;
                await writeData(data);
                revalidatePath(`/icus/${icuId}`);
                return { success: true };
            }
            return { error: 'Hall not found.' };

        case 'add-bed':
            const hallForNewBed = icu.halls.find((h: Hall) => h.id === payload.hallId);
            if (hallForNewBed) {
                const newBed: Bed = { id: `b${data.nextBedId++}`, name: payload.name || `${hallForNewBed.beds.length + 1}`, status: null };
                hallForNewBed.beds.push(newBed);
                await writeData(data);
                revalidatePath(`/icus/${icuId}`);
                const { peekPassword, editPassword, supervisorPassword, ...secureIcu } = icu;
                return { success: true, icu: JSON.parse(JSON.stringify(secureIcu)) };
            }
            return { error: 'Hall not found.' };
            
        case 'delete-bed':
             const hallForBedDeletion = icu.halls.find((h: Hall) => h.id === payload.hallId);
             if (hallForBedDeletion) {
                hallForBedDeletion.beds = hallForBedDeletion.beds.filter((b: Bed) => b.id !== payload.bedId);
                await writeData(data);
                revalidatePath(`/icus/${icuId}`);
                return { success: true };
            }
            return { error: 'Hall not found.' };

        case 'update-bed-status':
            const hallForBedStatus = icu.halls.find((h: Hall) => h.id === payload.hallId);
            if (hallForBedStatus) {
                const bedToUpdate = hallForBedStatus.beds.find((b: Bed) => b.id === payload.bedId);
                if (bedToUpdate) {
                    bedToUpdate.status = payload.status;
                    await writeData(data);
                    revalidatePath(`/icus/${icuId}`);
                    return { success: true };
                }
                return { error: 'Bed not found.' };
            }
            return { error: 'Hall not found.' };
        
        case 'rename-bed':
            const hallToFind = icu.halls.find((h: Hall) => h.id === payload.hallId);
            if (hallToFind) {
                const bedToRename = hallToFind.beds.find((b: Bed) => b.id === payload.bedId);
                if (bedToRename) {
                    bedToRename.name = payload.newName;
                    await writeData(data);
                    revalidatePath(`/icus/${icuId}`);
                    return { success: true };
                }
                return { error: 'Bed not found.' };
            }
            return { error: 'Hall not found.' };
        
        case 'update-bed-extra-status': {
            const { hallId, bedId, isBooked, isUnavailable } = payload;
            
            // This is a special case to find bed across all halls since hallId may not be correct
            let bed: Bed | undefined;
            for(const hall of icu.halls) {
                bed = hall.beds.find((b: Bed) => b.id === bedId);
                if(bed) break;
            }

            if (bed) {
                if(isBooked !== undefined) bed.isBooked = isBooked;
                if(isUnavailable !== undefined) bed.isUnavailable = isUnavailable;
                await writeData(data);
                revalidatePath(`/icus/${icuId}`);
                return { success: true };
            }

            return { error: 'Bed not found.' };
        }

        case 'discharge-all-beds-in-hall': {
            const { hallId } = payload;
            const hall = icu.halls.find((h: Hall) => h.id === hallId);
            if (hall) {
                hall.beds.forEach((bed: Bed) => {
                    bed.patient = undefined;
                });
                await writeData(data);
                revalidatePath(`/icus/${icuId}`);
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
            const reorderedHalls = hallIds.map((id: string) => originalHalls.find((h: Hall) => h.id === id)).filter(Boolean) as Hall[];

            if (reorderedHalls.length !== originalHalls.length) {
                return { error: 'Mismatch in hall IDs.' };
            }
            
            icu.halls = reorderedHalls;

            await writeData(data);
            revalidatePath(`/icus/${icuId}`);
            return { success: true };
        }
    }
    
    return { error: 'Invalid action.' };
}

export async function getSummary(icuId: string) {
    const data = await readData();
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
