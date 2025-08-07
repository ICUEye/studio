

export interface SofaState {
  respiration: string;
  coagulation: string;
  liver: string;
  cardiovascular: string;
  cns: string;
  renal: string;
}

export const initialSofaState: SofaState = {
    respiration: '0',
    coagulation: '0',
    liver: '0',
    cardiovascular: '0',
    cns: '0',
    renal: '0'
};


export interface ApacheState {
  temperature: string;
  map: string;
  heartRate: string;
  respiratoryRate: string;
  oxygenation: string;
  arterialPh: string;
  serumSodium: string;
  serumPotassium: string;
  serumCreatinine: string;
  hematocrit: string;
  wbc: string;
  gcs: string;
  age: string;
  chronicHealth: string;
}

export const initialApacheState: ApacheState = {
    temperature: '0',
    map: '0',
    heartRate: '0',
    respiratoryRate: '0',
    oxygenation: '0',
    arterialPh: '0',
    serumSodium: '0',
    serumPotassium: '0',
    serumCreatinine: '0',
    hematocrit: '0',
    wbc: '0',
    gcs: '15',
    age: '0',
    chronicHealth: '0'
};

