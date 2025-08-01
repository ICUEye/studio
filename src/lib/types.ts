
export interface Patient {
    id: string;
    name: string;
    age: number;
    admissionDate?: string;
    lastUpdated?: string;
    gender?: 'Male' | 'Female' | 'Other';
    criticalValues?: string;
    sofaScore?: number | string;
    apacheScore?: number | string;
    isolationRequired?: boolean;
    canBeTransferred?: boolean;
    vasopressors?: string;
    oxygenationType?: 'Room Air' | 'Nasal Cannula' | 'High-Flow' | 'Ventilator';
    diagnosis?: string;
    feeding?: string;
    anticoagulant?: string;
    icuFellow?: string;
    plan?: string;
}

export interface Bed {
  id: string;
  name?: string;
  patient?: Patient;
  status?: 'Isolation' | 'CPR' | null;
  isBooked?: boolean;
  isUnavailable?: boolean;
}

export interface Hall {
  id: string;
  name: string;
  beds: Bed[];
}

export interface ICU {
  id: string;
  name: string;
  peakPassword?: string;
  editPassword?: string;
  managementPassword?: string;
  halls?: Hall[];
}

export interface ManagePasswordState {
    success?: string | null;
    error?: string | null;
}

