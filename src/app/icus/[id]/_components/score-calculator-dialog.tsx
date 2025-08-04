
'use client';

import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import type { Patient } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';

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
    gcs: '0',
    age: '0',
    chronicHealth: '0'
};

interface ScoreCalculatorDialogProps {
  scoreType: 'sofa' | 'apache';
  units: 'mg/dL' | 'µmol/L';
  patient: Patient;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScoreCalculated: (scoreType: 'sofa' | 'apache', score: number) => void;
  sofaState: SofaState;
  setSofaState: Dispatch<SetStateAction<SofaState>>;
  apacheState: ApacheState;
  setApacheState: Dispatch<SetStateAction<ApacheState>>;
}

const SelectWithLabel = ({ label, id, value, onValueChange, children }: { label: string; id: string; value: string; onValueChange: (value: string) => void; children: React.ReactNode }) => (
    <div className="col-span-2 grid grid-cols-2 items-center">
        <Label htmlFor={id} className="text-right pr-4">{label}</Label>
        <Select value={value} onValueChange={onValueChange}>
            <SelectTrigger id={id}><SelectValue /></SelectTrigger>
            <SelectContent>
                {children}
            </SelectContent>
        </Select>
    </div>
);


export function ScoreCalculatorDialog({ 
    scoreType, 
    units, 
    open, 
    onOpenChange, 
    onScoreCalculated, 
    patient,
    sofaState,
    setSofaState,
    apacheState,
    setApacheState
}: ScoreCalculatorDialogProps) {

  useEffect(() => {
    if (open && scoreType === 'apache') {
        const newApacheState = { ...apacheState };
        if (patient.age) {
          if (patient.age >= 75) newApacheState.age = '6';
          else if (patient.age >= 65) newApacheState.age = '5';
          else if (patient.age >= 55) newApacheState.age = '3';
          else if (patient.age >= 45) newApacheState.age = '2';
          else newApacheState.age = '0';
        }
        setApacheState(newApacheState);
    }
    // No change needed for SOFA as it's less dependent on initial patient data in this implementation
  }, [open, scoreType, patient.age]); // Only re-run if these specific dependencies change

  const calculateSofaScore = () => {
    return Object.values(sofaState).reduce((sum, value) => sum + Number(value), 0);
  };

  const calculateApacheScore = () => {
    return Object.values(apacheState).reduce((sum, value) => sum + Number(value), 0);
  };

  const handleCalculate = () => {
    const score = scoreType === 'sofa' ? calculateSofaScore() : calculateApacheScore();
    onScoreCalculated(scoreType, score);
    onOpenChange(false);
  };

  const handleSofaChange = (field: keyof SofaState, value: string) => {
    setSofaState(s => ({ ...s, [field]: value }));
  };

  const handleApacheChange = (field: keyof ApacheState, value: string) => {
    setApacheState(s => ({ ...s, [field]: value }));
  };
  
  const getBilirubinLabel = () => `Liver (Bilirubin, ${units})`;
  const getCreatinineLabel = () => `Renal (Creatinine, ${units})`;
  const getApacheCreatinineLabel = () => `Serum Creatinine (${units})`;

  const renderSofaCalculator = () => (
    <ScrollArea className="h-96 pr-4">
      <div className="grid grid-cols-1 gap-y-4">
        <SelectWithLabel label="Respiration (PaO2/FiO2)" id="sofa-respiration" value={sofaState.respiration} onValueChange={v => handleSofaChange('respiration', v)}>
            <SelectItem value="0">&gt;= 400</SelectItem>
            <SelectItem value="1">&lt; 400</SelectItem>
            <SelectItem value="2">&lt; 300</SelectItem>
            <SelectItem value="3">&lt; 200 (with respiratory support)</SelectItem>
            <SelectItem value="4">&lt; 100 (with respiratory support)</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Coagulation (Platelets)" id="sofa-coagulation" value={sofaState.coagulation} onValueChange={v => handleSofaChange('coagulation', v)}>
            <SelectItem value="0">&gt;= 150</SelectItem>
            <SelectItem value="1">&lt; 150</SelectItem>
            <SelectItem value="2">&lt; 100</SelectItem>
            <SelectItem value="3">&lt; 50</SelectItem>
            <SelectItem value="4">&lt; 20</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label={getBilirubinLabel()} id="sofa-liver" value={sofaState.liver} onValueChange={v => handleSofaChange('liver', v)}>
          {units === 'mg/dL' ? (
              <>
                  <SelectItem value="0">&lt; 1.2</SelectItem>
                  <SelectItem value="1">1.2 - 1.9</SelectItem>
                  <SelectItem value="2">2.0 - 5.9</SelectItem>
                  <SelectItem value="3">6.0 - 11.9</SelectItem>
                  <SelectItem value="4">&gt;= 12.0</SelectItem>
              </>
          ) : (
              <>
                  <SelectItem value="0">&lt; 20</SelectItem>
                  <SelectItem value="1">20 - 32</SelectItem>
                  <SelectItem value="2">33 - 101</SelectItem>
                  <SelectItem value="3">102 - 204</SelectItem>
                  <SelectItem value="4">&gt; 204</SelectItem>
              </>
          )}
        </SelectWithLabel>
        <SelectWithLabel label="Cardiovascular" id="sofa-cardio" value={sofaState.cardiovascular} onValueChange={v => handleSofaChange('cardiovascular', v)}>
            <SelectItem value="0">MAP &gt;= 70 mmHg</SelectItem>
            <SelectItem value="1">MAP &lt; 70 mmHg</SelectItem>
            <SelectItem value="2">Dopamine &lt;= 5 or Dobutamine (any dose)</SelectItem>
            <SelectItem value="3">Dopamine &gt; 5 or Epinephrine &lt;= 0.1 or Norepinephrine &lt;= 0.1</SelectItem>
            <SelectItem value="4">Dopamine &gt; 15 or Epinephrine &gt; 0.1 or Norepinephrine &gt; 0.1</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="CNS (Glasgow Coma Scale)" id="sofa-cns" value={sofaState.cns} onValueChange={v => handleSofaChange('cns', v)}>
            <SelectItem value="0">15</SelectItem>
            <SelectItem value="1">13-14</SelectItem>
            <SelectItem value="2">10-12</SelectItem>
            <SelectItem value="3">6-9</SelectItem>
            <SelectItem value="4">&lt; 6</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label={getCreatinineLabel()} id="sofa-renal" value={sofaState.renal} onValueChange={v => handleSofaChange('renal', v)}>
            {units === 'mg/dL' ? (
                <>
                    <SelectItem value="0">Creatinine &lt; 1.2</SelectItem>
                    <SelectItem value="1">Creatinine 1.2-1.9</SelectItem>
                    <SelectItem value="2">Creatinine 2.0-3.4</SelectItem>
                    <SelectItem value="3">Creatinine 3.5-4.9 or UO &lt; 500 ml/d</SelectItem>
                    <SelectItem value="4">Creatinine &gt;= 5.0 or UO &lt; 200 ml/d</SelectItem>
                </>
            ) : (
                <>
                    <SelectItem value="0">Creatinine &lt; 110</SelectItem>
                    <SelectItem value="1">Creatinine 110-170</SelectItem>
                    <SelectItem value="2">Creatinine 171-299</SelectItem>
                    <SelectItem value="3">Creatinine 300-440 or UO &lt; 500 ml/d</SelectItem>
                    <SelectItem value="4">Creatinine &gt; 440 or UO &lt; 200 ml/d</SelectItem>
                </>
            )}
        </SelectWithLabel>
      </div>
    </ScrollArea>
  );

  const renderApacheCalculator = () => (
    <ScrollArea className="h-96 pr-4">
       <div className="grid grid-cols-1 gap-y-4">
        <SelectWithLabel label="Age" id="apache-age" value={apacheState.age} onValueChange={v => handleApacheChange('age', v)}>
            <SelectItem value="0">&lt;= 44</SelectItem>
            <SelectItem value="2">45-54</SelectItem>
            <SelectItem value="3">55-64</SelectItem>
            <SelectItem value="5">65-74</SelectItem>
            <SelectItem value="6">&gt;= 75</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="History of Severe Organ Insufficiency" id="apache-chronic" value={apacheState.chronicHealth} onValueChange={v => handleApacheChange('chronicHealth', v)}>
            <SelectItem value="0">No</SelectItem>
            <SelectItem value="2">Yes, for nonoperative or emergency postoperative patients</SelectItem>
            <SelectItem value="5">Yes, for elective postoperative patients</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Rectal Temperature (°C)" id="apache-temp" value={apacheState.temperature} onValueChange={v => handleApacheChange('temperature', v)}>
            <SelectItem value="0">36-38.4</SelectItem>
            <SelectItem value="1">34-35.9 or 38.5-38.9</SelectItem>
            <SelectItem value="2">32-33.9</SelectItem>
            <SelectItem value="3">30-31.9 or 39-40.9</SelectItem>
            <SelectItem value="4">&lt;= 29.9 or &gt;= 41</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Mean Arterial Pressure (mmHg)" id="apache-map" value={apacheState.map} onValueChange={v => handleApacheChange('map', v)}>
            <SelectItem value="0">70-109</SelectItem>
            <SelectItem value="2">50-69 or 110-129</SelectItem>
            <SelectItem value="3">130-159</SelectItem>
            <SelectItem value="4">&lt;= 49 or &gt;= 160</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Heart Rate (beats/min)" id="apache-hr" value={apacheState.heartRate} onValueChange={v => handleApacheChange('heartRate', v)}>
            <SelectItem value="0">70-109</SelectItem>
            <SelectItem value="2">55-69 or 110-139</SelectItem>
            <SelectItem value="3">40-54 or 140-179</SelectItem>
            <SelectItem value="4">&lt;= 39 or &gt;= 180</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Respiratory Rate (breaths/min)" id="apache-rr" value={apacheState.respiratoryRate} onValueChange={v => handleApacheChange('respiratoryRate', v)}>
            <SelectItem value="0">12-24</SelectItem>
            <SelectItem value="1">10-11 or 25-34</SelectItem>
            <SelectItem value="2">6-9</SelectItem>
            <SelectItem value="3">35-49</SelectItem>
            <SelectItem value="4">&lt;= 5 or &gt;= 50</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Arterial pH" id="apache-ph" value={apacheState.arterialPh} onValueChange={v => handleApacheChange('arterialPh', v)}>
            <SelectItem value="0">7.33-7.49</SelectItem>
            <SelectItem value="1">7.5-7.59</SelectItem>
            <SelectItem value="2">7.25-7.32</SelectItem>
            <SelectItem value="3">7.15-7.24 or 7.6-7.69</SelectItem>
            <SelectItem value="4">&lt; 7.15 or &gt;= 7.7</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Serum Sodium (mmol/L)" id="apache-sodium" value={apacheState.serumSodium} onValueChange={v => handleApacheChange('serumSodium', v)}>
            <SelectItem value="0">130-149</SelectItem>
            <SelectItem value="1">150-154</SelectItem>
            <SelectItem value="2">120-129 or 155-159</SelectItem>
            <SelectItem value="3">111-119 or 160-179</SelectItem>
            <SelectItem value="4">&lt;= 110 or &gt;= 180</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Serum Potassium (mmol/L)" id="apache-potassium" value={apacheState.serumPotassium} onValueChange={v => handleApacheChange('serumPotassium', v)}>
            <SelectItem value="0">3.5-5.4</SelectItem>
            <SelectItem value="1">3-3.4 or 5.5-5.9</SelectItem>
            <SelectItem value="2">2.5-2.9</SelectItem>
            <SelectItem value="3">6-6.9</SelectItem>
            <SelectItem value="4">&lt; 2.5 or &gt;= 7</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label={getApacheCreatinineLabel()} id="apache-creatinine" value={apacheState.serumCreatinine} onValueChange={v => handleApacheChange('serumCreatinine', v)}>
            {units === 'mg/dL' ? (
                <>
                    <SelectItem value="0">&lt; 1.5</SelectItem>
                    <SelectItem value="2">1.5-1.9 or (Acute Renal Failure)</SelectItem>
                    <SelectItem value="3">2.0-3.4</SelectItem>
                    <SelectItem value="4">&gt;= 3.5</SelectItem>
                </>
            ) : (
                <>
                    <SelectItem value="0">&lt; 133</SelectItem>
                    <SelectItem value="2">133-176 or (Acute Renal Failure)</SelectItem>
                    <SelectItem value="3">177-308</SelectItem>
                    <SelectItem value="4">&gt;= 309</SelectItem>
                </>
            )}
        </SelectWithLabel>
        <SelectWithLabel label="Hematocrit (%)" id="apache-hct" value={apacheState.hematocrit} onValueChange={v => handleApacheChange('hematocrit', v)}>
            <SelectItem value="0">30-45.9</SelectItem>
            <SelectItem value="1">46-49.9</SelectItem>
            <SelectItem value="2">20-29.9 or 50-59.9</SelectItem>
            <SelectItem value="4">&lt; 20 or &gt;= 60</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="White Blood Count (1000s)" id="apache-wbc" value={apacheState.wbc} onValueChange={v => handleApacheChange('wbc', v)}>
            <SelectItem value="0">3-14.9</SelectItem>
            <SelectItem value="1">15-19.9</SelectItem>
            <SelectItem value="2">1-2.9 or 20-39.9</SelectItem>
            <SelectItem value="4">&lt; 1 or &gt;= 40</SelectItem>
        </SelectWithLabel>
         <SelectWithLabel label="Glasgow Coma Score (GCS)" id="apache-gcs" value={apacheState.gcs} onValueChange={v => handleApacheChange('gcs', v)}>
            <SelectItem value="0">15</SelectItem>
            <SelectItem value="1">14</SelectItem>
            <SelectItem value="2">13</SelectItem>
            <SelectItem value="3">12</SelectItem>
            <SelectItem value="4">11</SelectItem>
            <SelectItem value="5">10</SelectItem>
            <SelectItem value="6">9</SelectItem>
            <SelectItem value="7">8</SelectItem>
            <SelectItem value="8">7</SelectItem>
            <SelectItem value="9">6</SelectItem>
            <SelectItem value="10">5</SelectItem>
            <SelectItem value="11">4</SelectItem>
            <SelectItem value="12">3</SelectItem>
        </SelectWithLabel>
      </div>
    </ScrollArea>
  );
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md md:max-w-xl">
        <DialogHeader>
          <DialogTitle>{scoreType === 'sofa' ? 'SOFA Score Calculator' : 'APACHE II Score Calculator'}</DialogTitle>
        </DialogHeader>
        <div className="py-4">
            {scoreType === 'sofa' ? renderSofaCalculator() : renderApacheCalculator()}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={handleCalculate}>Calculate & Apply</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
