
'use server';

import type { ICU, ManagePasswordState, Patient, Hall, Bed } from '@/lib/types';
import { revalidatePath } from 'next/cache';

// In-memory database
let db: {
  icus: ICU[];
  adminPassword: string;
  nextId: number;
  nextHallId: number;
  nextBedId: number;
} = {
  icus: [
    {
      "id": "1",
      "name": "General ICU",
      "peekPassword": "P",
      "editPassword": "E",
      "supervisorPassword": "S",
      "halls": [
        {
          "id": "h1",
          "name": "Hall A",
          "beds": [
            {
              "id": "b1",
              "name": "1",
              "patient": {
                "id": "1234567890",
                "name": "John Doe",
                "age": 65,
                "admissionDate": "2024-07-20T10:00:00Z",
                "lastUpdated": "2024-07-20T10:00:00Z",
                "gender": "Male",
                "vasopressors": "Norepinephrine",
                "anticoagulant": "",
                "isolationRequired": true,
                "canBeTransferred": false,
                "feeding": "NG Tube",
                "sofaScore": 12,
                "apacheScore": 28,
                "diagnosis": "Pneumonia"
              },
              "status": "Isolation"
            },
            {
              "id": "b2",
              "name": "2",
              "patient": {
                "id": "2345678901",
                "name": "Jane Smith",
                "age": 48,
                "admissionDate": "2024-07-10T15:30:00Z",
                "lastUpdated": "2024-07-24T10:00:00Z",
                "gender": "Female",
                "oxygenationType": [
                  "Ventilator"
                ],
                "canBeTransferred": true,
                "feeding": "IV",
                "sofaScore": 8,
                "apacheScore": 22,
                "diagnosis": "Sepsis",
                "intubationDate": "2024-07-11T00:00:00Z"
              },
              "status": "CPR"
            },
            {
              "id": "b3",
              "name": "3",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            }
          ]
        },
        {
          "id": "h2",
          "name": "Hall B",
          "beds": [
            {
              "id": "b4",
              "name": "1",
              "patient": {
                "id": "3456789012",
                "name": "Peter Jones",
                "age": 72,
                "admissionDate": "2024-07-21T08:00:00Z",
                "lastUpdated": "2024-07-21T08:00:00Z",
                "gender": "Male",
                "feeding": "Oral",
                "sofaScore": 5,
                "apacheScore": 18,
                "diagnosis": "Myocardial Infarction"
              },
              "status": null
            },
            {
              "id": "b5",
              "name": "2",
              "status": null,
              "isBooked": true,
              "isUnavailable": false
            }
          ]
        }
      ]
    },
    {
      "id": "2",
      "name": "Cardiac ICU",
      "peekPassword": "Pp",
      "editPassword": "E",
      "supervisorPassword": "S",
      "halls": [
        {
          "id": "h3",
          "name": "Heart Hall",
          "beds": [
            {
              "id": "b6",
              "name": "1",
              "patient": {
                "id": "4567890123",
                "name": "Emily White",
                "age": 55,
                "admissionDate": "2024-07-23T12:00:00Z",
                "lastUpdated": "2024-07-23T12:00:00Z",
                "gender": "Female",
                "feeding": "",
                "sofaScore": 9,
                "apacheScore": 25,
                "diagnosis": "Heart Failure"
              },
              "status": null
            },
            {
              "id": "b7",
              "name": "2",
              "status": null
            }
          ]
        }
      ]
    },
    {
      "id": "3",
      "name": "Neurological ICU",
      "peekPassword": "P",
      "editPassword": "E",
      "supervisorPassword": "S",
      "halls": [
        {
          "id": "h9",
          "name": "A",
          "beds": [
            {
              "id": "b49",
              "name": "1",
              "status": null
            },
            {
              "id": "b50",
              "name": "2",
              "status": null
            }
          ]
        }
      ]
    },
    {
      "id": "4",
      "name": "BICU",
      "peekPassword": "Peek",
      "editPassword": "ICU Fellow",
      "supervisorPassword": "S",
      "halls": [
        {
          "id": "h5",
          "name": "A",
          "beds": [
            {
              "id": "b15",
              "name": "A1",
              "status": null,
              "isUnavailable": false,
              "isBooked": false,
              "patient": {
                "id": "1234567890",
                "name": "عبدالسميع عبدالمعين عبدالسلام عبدالهادي",
                "age": 90,
                "admissionDate": "2025-05-31T21:00:00.000Z",
                "gender": "Male",
                "criticalValues": "High PCO2, Low Hgb, High WBC, Low Platelets, Low Na",
                "sofaScore": 2,
                "apacheScore": 10,
                "isolationRequired": true,
                "canBeTransferred": true,
                "vasopressors": "Dopamin",
                "oxygenationType": [
                  "Ventilator"
                ],
                "diagnosis": "Sepsis",
                "feeding": "",
                "anticoagulant": "",
                "icuFellow": "obaidah",
                "plan": "DNR",
                "intubationDate": "2025-06-30T21:00:00.000Z",
                "lastUpdated": "2025-08-04T16:53:34.828Z",
                "history": "",
                "labs": {
                  "ph": "7.40",
                  "pco2": "80",
                  "hco3": "10",
                  "po2": "100",
                  "hgb": "5",
                  "wbc": "90",
                  "platelets": "10",
                  "na": "100",
                  "k": "3",
                  "cl": "50",
                  "bun": "20",
                  "cr": "500",
                  "glucose": "100",
                  "ca": "1.2"
                }
              }
            },
            {
              "id": "b18",
              "name": "A2",
              "status": null,
              "isBooked": true,
              "isUnavailable": false
            },
            {
              "id": "b21",
              "name": "A3",
              "status": null,
              "isUnavailable": false,
              "isBooked": false,
              "patient": {
                "id": "1235677897",
                "name": "Sara",
                "age": 6,
                "admissionDate": "2025-08-03T22:23:24.094Z",
                "gender": "Female",
                "criticalValues": "",
                "sofaScore": 4,
                "apacheScore": 6,
                "isolationRequired": true,
                "canBeTransferred": true,
                "vasopressors": "",
                "oxygenationType": [
                  "tracheostomy"
                ],
                "diagnosis": "Dfhjbcc\n",
                "feeding": "",
                "anticoagulant": "",
                "icuFellow": "Obaidah",
                "plan": "",
                "history": "",
                "labs": {},
                "lastUpdated": "2025-08-03T22:24:08.925Z"
              }
            },
            {
              "id": "b22",
              "name": "A4",
              "status": null,
              "isBooked": false,
              "patient": {
                "id": "1234567890",
                "name": "محمد سعيد مصطفى عليان",
                "age": 50,
                "admissionDate": "2025-08-03T18:30:40.472Z",
                "gender": "Male",
                "criticalValues": "",
                "sofaScore": 20,
                "apacheScore": 30,
                "isolationRequired": true,
                "canBeTransferred": true,
                "vasopressors": "Noradrenaline",
                "oxygenationType": [
                  "BiPAP"
                ],
                "diagnosis": "Sepsis",
                "feeding": "",
                "anticoagulant": "",
                "icuFellow": "Obaidah ",
                "plan": "",
                "lastUpdated": "2025-08-04T13:46:15.620Z"
              },
              "isUnavailable": false
            },
            {
              "id": "b23",
              "name": "A5",
              "status": null,
              "isUnavailable": true
            },
            {
              "id": "b24",
              "name": "A6",
              "status": null,
              "isBooked": false
            },
            {
              "id": "b25",
              "name": "A7",
              "status": null
            },
            {
              "id": "b26",
              "name": "A8",
              "status": null
            },
            {
              "id": "b27",
              "name": "A9",
              "status": null
            },
            {
              "id": "b28",
              "name": "A10",
              "status": null
            },
            {
              "id": "b29",
              "name": "A11",
              "status": null
            },
            {
              "id": "b30",
              "name": "A12",
              "status": null
            },
            {
              "id": "b31",
              "name": "A13",
              "status": null
            },
            {
              "id": "b32",
              "name": "A38",
              "status": "Isolation"
            }
          ]
        },
        {
          "id": "h6",
          "name": "B",
          "beds": [
            {
              "id": "b10",
              "name": "B1",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b11",
              "name": "B2",
              "status": null,
              "isUnavailable": false,
              "isBooked": false
            },
            {
              "id": "b12",
              "name": "B3",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b13",
              "name": "B4",
              "status": null
            },
            {
              "id": "b14",
              "name": "B5",
              "status": null
            },
            {
              "id": "b19",
              "name": "B6",
              "status": null
            },
            {
              "id": "b33",
              "name": "B7",
              "status": null
            },
            {
              "id": "b34",
              "name": "B8",
              "status": null
            },
            {
              "id": "b35",
              "name": "B9",
              "status": null
            },
            {
              "id": "b36",
              "name": "B10",
              "status": null
            },
            {
              "id": "b37",
              "name": "B11",
              "status": null
            },
            {
              "id": "b38",
              "name": "B12",
              "status": null
            },
            {
              "id": "b39",
              "name": "B13",
              "status": null
            },
            {
              "id": "b40",
              "name": "B54",
              "status": "Isolation"
            },
            {
              "id": "b41",
              "name": "B55",
              "status": "Isolation"
            },
            {
              "id": "b42",
              "name": "Iso1",
              "status": "Isolation"
            },
            {
              "id": "b43",
              "name": "Iso2",
              "status": "Isolation"
            },
            {
              "id": "b44",
              "name": "Iso3",
              "status": "Isolation"
            },
            {
              "id": "b45",
              "name": "Iso4",
              "status": "Isolation"
            }
          ]
        },
        {
          "id": "h7",
          "name": "D",
          "beds": [
            {
              "id": "b16",
              "name": "D1",
              "status": null
            },
            {
              "id": "b17",
              "name": "D2",
              "status": null
            },
            {
              "id": "b20",
              "name": "D3",
              "status": null
            },
            {
              "id": "b46",
              "name": "D4",
              "status": null
            },
            {
              "id": "b47",
              "name": "D5",
              "status": null
            },
            {
              "id": "b48",
              "name": "D6",
              "status": null
            },
            {
              "id": "b51",
              "name": "D7",
              "status": null
            },
            {
              "id": "b52",
              "name": "D8",
              "status": null
            },
            {
              "id": "b53",
              "name": "D9",
              "status": null
            },
            {
              "id": "b54",
              "name": "D10",
              "status": null
            },
            {
              "id": "b55",
              "name": "D11",
              "status": null
            },
            {
              "id": "b56",
              "name": "D12",
              "status": null
            },
            {
              "id": "b57",
              "name": "D13",
              "status": "CPR"
            }
          ]
        }
      ],
      "units": "µmol/L"
    }
  ],
  "adminPassword": "Saja",
  "nextId": 5,
  "nextHallId": 10,
  "nextBedId": 63
};


// The database is now in-memory, so it will reset on each server restart.
// This is suitable for a prototype/demo environment and resolves deployment issues.

async function readData() {
    // Return a deep copy to prevent direct mutation of the in-memory db
    return JSON.parse(JSON.stringify(db));
}

async function writeData(data: any) {
    // Update the in-memory db object
    db = data;
    return;
}

// Wrapper to ensure atomic-like operations on the in-memory object
async function performAtomicUpdate<T>(updateFn: (data: any) => T | Promise<T>): Promise<T> {
  const data = await readData();
  const result = await updateFn(data);
  // Only write if the update function did not explicitly return a 'doNotWrite' flag
  if ((result as any) !== 'doNotWrite') {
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
  return data.icus.map(({halls, peekPassword, editPassword, supervisorPassword, ...rest}: ICU) => rest);
}

export async function getICUById(id: string): Promise<{ icu?: ICU, error?: string }> {
    const data = await readData();
    const icu = data.icus.find((icu: ICU) => icu.id === id);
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

            case 'rename-hall': {
                const hallToRename = icu.halls.find((h: Hall) => h.id === payload.hallId);
                if (hallToRename) {
                    if (payload.newName.trim() === '') {
                        finalResult = { error: 'Hall name cannot be empty.', success: false };
                        return; // doNotWrite
                    }
                    hallToRename.name = payload.newName;
                }
                else finalResult = { error: 'Hall not found.', success: false };
                break;
            }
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
                    if (payload.newName.trim() === '') {
                        finalResult = { error: 'Bed name cannot be empty.', success: false };
                        return; // doNotWrite
                    }
                    const isNameTaken = hallToFind.beds.some(b => b.name === payload.newName && b.id !== payload.bedId);

                    if (isNameTaken) {
                        finalResult = { error: `Bed name "${payload.newName}" is already in use in this hall.`, success: false };
                        return; // doNotWrite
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
                finalResult = { error: 'Invalid action specified.', success: false };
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
    const data = await readData(); // No write operation, so atomic wrapper not strictly needed but good for consistency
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


    