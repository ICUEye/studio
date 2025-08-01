
export interface ICU {
  id: string;
  name: string;
  peakPassword?: string;
  editPassword?: string;
}

export interface ManagePasswordState {
    success?: string | null;
    error?: string | null;
}
