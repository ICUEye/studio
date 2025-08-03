

export interface Patient {
    id: string;
    name: string;
    age: number;
    admissionDate?: string;
    lastUpdated?: string;
    gender?: 'Male' | 'Female';
    criticalValues?: string;
    sofaScore?: number | string;
    apacheScore?: number | string;
    isolationRequired?: boolean;
    canBeTransferred?: boolean;
    vasopressors?: string;
    oxygenationType?: string[];
    diagnosis?: string;
    feeding?: string;
    anticoagulant?: string;
    icuFellow?: string;
    plan?: string;
    intubationDate?: string;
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
  id:string;
  name: string;
  beds: Bed[];
}

export interface ICU {
  id: string;
  name: string;
  peekPassword?: string;
  editPassword?: string;
  supervisorPassword?: string;
  units?: 'mg/dL' | 'µmol/L';
  halls?: Hall[];
}

export interface ManagePasswordState {
    success?: string | null;
    error?: string | null;
}

    