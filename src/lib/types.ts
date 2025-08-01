
export interface Bed {
  id: string;
  patient?: {
    name: string;
    age: number;
  };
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
  halls?: Hall[];
}

export interface ManagePasswordState {
    success?: string | null;
    error?: string | null;
}
