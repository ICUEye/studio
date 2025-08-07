

export interface VitalSigns {
    temperature?: number | string;
    systolicBp?: number | string;
    diastolicBp?: number | string;
    map?: number | string;
    heartRate?: number | string;
    respiratoryRate?: number | string;
    gcs?: number | string;
    spo2?: number | string;
}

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
    history?: string;
    labs?: {
        ph?: number | string;
        pco2?: number | string;
        hco3?: number | string;
        po2?: number | string;
        be?: number | string;
        lactate?: number | string;
        hgb?: number | string;
        wbc?: number | string;
        platelets?: number | string;
        na?: number | string;
        k?: number | string;
        cl?: number | string;
        bun?: number | string;
        cr?: number | string;
        glucose?: number | string;
        ca?: number | string;
        mg?: number | string;
        po4?: number | string;
    };
    vitalSigns?: VitalSigns;
}

export interface Bed {
  id: string;
  name?: string;
  patientId?: string | null;
  patient?: Patient; // This is populated at runtime, not stored in DB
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

export interface Db {
  icus: ICU[];
  patients: Patient[];
  adminPassword?: string;
  nextIcuId: number;
  nextHallId: number;
  nextBedId: number;
}


export interface ManagePasswordState {
    success?: string | null;
    error?: string | null;
}

export type SummaryData = {
    icuName: string;
    halls: {
        hallName: string;
        beds: {
            bedName?: string;
            status: string;
            patientName?: string;
            patientId?: string;
            age?: number;
            gender?: "Male" | "Female";
            admissionDate?: string;
            diagnosis?: string;
            sofaScore?: number | string;
            apacheScore?: number | string;
            plan?: string;
            oxygenation?: string;
        }[];
    }[];
};
