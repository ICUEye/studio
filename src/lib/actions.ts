
'use server';

import type { ICU, ManagePasswordState } from '@/lib/types';
import { revalidatePath } from 'next/cache';

// In-memory store to simulate a database.
const icus: ICU[] = [
  { 
    id: '1', 
    name: 'General ICU', 
    peakPassword: 'peak', 
    editPassword: 'edit',
    halls: [
        { 
            id: 'h1', 
            name: 'Hall A', 
            beds: [
                { id: 'b1', patient: { name: 'John Doe', age: 65 } },
                { id: 'b2', patient: { name: 'Jane Smith', age: 48 } },
                { id: 'b3' }
            ] 
        },
        {
            id: 'h2',
            name: 'Hall B',
            beds: [
                { id: 'b4', patient: { name: 'Peter Jones', age: 72 } },
                { id: 'b5' }
            ]
        }
    ]
  },
  { 
    id: '2', 
    name: 'Cardiac ICU', 
    peakPassword: 'peak', 
    editPassword: 'edit',
    halls: [
      {
        id: 'h3',
        name: 'Heart Hall',
        beds: [
          { id: 'b6', patient: { name: 'Emily White', age: 55 } },
          { id: 'b7' }
        ]
      }
    ]
  },
  { id: '3', name: 'Neurological ICU', peakPassword: 'peak', editPassword: 'edit' },
];

let nextId = 4;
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

  // Revalidate to ensure pages that might use this see the change
  revalidatePath('/icus/edit');
  revalidatePath('/icus');

  return { success: 'Management password updated successfully.' };
}

export async function getICUs(): Promise<ICU[]> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  // Return a deep copy to avoid mutations affecting the original data.
  // We only need top-level info for the list.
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

  const icuIndex = icus.findIndex((icu) => icu.id === id);

  if (icuIndex === -1) {
    return { error: 'ICU not found.' };
  }

  if (name) icus[icuIndex].name = name;
  if (peakPassword) icus[icuIndex].peakPassword = peakPassword;
  if (editPassword) icus[icuIndex].editPassword = editPassword;
  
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
