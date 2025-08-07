
'use client';

import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SofaState, ApacheState } from '@/lib/state';
import type { Patient } from '@/lib/types';

interface ScoreCalculatorDialogProps {
  scoreType: 'sofa' | 'apache';
  units: 'mg/dL' | 'µmol/L';
  patientData: Patient;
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
    patientData,
    sofaState,
    setSofaState,
    apacheState,
    setApacheState
}: ScoreCalculatorDialogProps) {

  useEffect(() => {
    // Save state to local storage whenever it changes
    if (scoreType === 'sofa') {
      try {
        localStorage.setItem('sofaState', JSON.stringify(sofaState));
      } catch (e) { console.error("Failed to save SOFA state:", e) }
    } else if (scoreType === 'apache') {
      try {
        localStorage.setItem('apacheState', JSON.stringify(apacheState));
      } catch (e) { console.error("Failed to save APACHE state:", e) }
    }
  }, [sofaState, apacheState, scoreType]);
  
  const getScoreFromValue = (value: number | undefined, thresholds: { score: string; min?: number; max?: number }[], isAscending = true) => {
      if (value === undefined || isNaN(value)) return '0';
      
      const sortedThresholds = isAscending 
        ? thresholds.sort((a,b) => (a.min ?? -Infinity) - (b.min ?? -Infinity))
        : thresholds.sort((a,b) => (b.max ?? Infinity) - (a.max ?? Infinity));

      for (const threshold of sortedThresholds) {
          const { min, max } = threshold;
          if (min !== undefined && max !== undefined) {
              if (value >= min && value <= max) return threshold.score;
          } else if (min !== undefined) {
              if (value >= min) return threshold.score;
          } else if (max !== undefined) {
              if (value <= max) return threshold.score;
          }
      }
      return '0';
  };

  useEffect(() => {
    if (!open) return;

    if (scoreType === 'sofa') {
        let newState = { ...sofaState };
        if (patientData.labs) {
             const platelets = Number(patientData.labs.platelets);
             newState.coagulation = getScoreFromValue(platelets, [
                { score: '0', min: 150 }, { score: '1', min: 100, max: 149 },
                { score: '2', min: 50, max: 99 }, { score: '3', min: 20, max: 49 },
                { score: '4', max: 19 }
             ], false);

             const bilirubin = Number(patientData.labs.cr);
             if (units === 'mg/dL') {
                newState.liver = getScoreFromValue(bilirubin, [
                    { score: '0', max: 1.1 }, { score: '1', min: 1.2, max: 1.9 },
                    { score: '2', min: 2.0, max: 5.9 }, { score: '3', min: 6.0, max: 11.9 },
                    { score: '4', min: 12.0 }
                ]);
             } else { // µmol/L
                newState.liver = getScoreFromValue(bilirubin, [
                    { score: '0', max: 19 }, { score: '1', min: 20, max: 32 },
                    { score: '2', min: 33, max: 101 }, { score: '3', min: 102, max: 204 },
                    { score: '4', min: 205 }
                ]);
             }

             const creatinine = Number(patientData.labs.cr);
             if (units === 'mg/dL') {
                newState.renal = getScoreFromValue(creatinine, [
                     { score: '0', max: 1.1 }, { score: '1', min: 1.2, max: 1.9 },
                     { score: '2', min: 2.0, max: 3.4 }, { score: '3', min: 3.5, max: 4.9 },
                     { score: '4', min: 5.0 }
                ]);
             } else { // µmol/L
                newState.renal = getScoreFromValue(creatinine, [
                    { score: '0', max: 109 }, { score: '1', min: 110, max: 170 },
                    { score: '2', min: 171, max: 299 }, { score: '3', min: 300, max: 440 },
                    { score: '4', min: 441 }
                ]);
             }
        }
        if (patientData.vitalSigns?.gcs) {
            const gcs = Number(patientData.vitalSigns.gcs);
            newState.cns = getScoreFromValue(gcs, [
                { score: '0', min: 15, max: 15 }, { score: '1', min: 13, max: 14 },
                { score: '2', min: 10, max: 12 }, { score: '3', min: 6, max: 9 },
                { score: '4', max: 5 }
            ], false);
        }
        if (patientData.vitalSigns?.map) {
            const map = Number(patientData.vitalSigns.map);
             if (!isNaN(map)) {
                // For scores 2, 3, 4, we can't reliably determine from free text.
                // But we can determine scores 0 and 1.
                if (!patientData.vasopressors) {
                    if (map >= 70) {
                        newState.cardiovascular = '0';
                    } else {
                        newState.cardiovascular = '1';
                    }
                }
            }
        }
        // Note: Respiration is complex and depends on treatments
        // not just simple values, so it is not auto-populated.
        setSofaState(newState);

    } else if (scoreType === 'apache') {
        let newState = { ...apacheState };
        
        if (patientData.age) {
            newState.age = getScoreFromValue(patientData.age, [
                { score: '0', max: 44 }, { score: '2', min: 45, max: 54 },
                { score: '3', min: 55, max: 64 }, { score: '5', min: 65, max: 74 },
                { score: '6', min: 75 }
            ]);
        }

        if (patientData.labs) {
            newState.arterialPh = getScoreFromValue(Number(patientData.labs.ph), [
                { score: '4', min: 7.70 }, { score: '3', min: 7.60, max: 7.69 },
                { score: '1', min: 7.50, max: 7.59 }, { score: '0', min: 7.33, max: 7.49 },
                { score: '2', min: 7.25, max: 7.32 }, { score: '3', min: 7.15, max: 7.24 },
                { score: '4', max: 7.14 }
            ], false);
            newState.serumSodium = getScoreFromValue(Number(patientData.labs.na), [
                { score: '4', min: 180 }, { score: '3', min: 160, max: 179 },
                { score: '2', min: 155, max: 159 }, { score: '1', min: 150, max: 154 },
                { score: '0', min: 130, max: 149 }, { score: '2', min: 120, max: 129 },
                { score: '3', min: 111, max: 119 }, { score: '4', max: 110 }
            ], false);
            newState.serumPotassium = getScoreFromValue(Number(patientData.labs.k), [
                 { score: '4', min: 7.0 }, { score: '3', min: 6.0, max: 6.9 },
                 { score: '1', min: 5.5, max: 5.9 }, { score: '0', min: 3.5, max: 5.4 },
                 { score: '1', min: 3.0, max: 3.4 }, { score: '2', min: 2.5, max: 2.9 },
                 { score: '4', max: 2.4 }
            ], false);
            
            let crValue = Number(patientData.labs.cr);
            if (units === 'µmol/L' && !isNaN(crValue)) {
                crValue = crValue / 88.4; // Convert to mg/dL
            }
             newState.serumCreatinine = getScoreFromValue(crValue, [
                { score: '4', min: 3.5 }, { score: '3', min: 2.0, max: 3.4 },
                { score: '2', min: 1.5, max: 1.9 }, { score: '0', max: 1.4 }
            ], false);

            const hgb = Number(patientData.labs.hgb);
            if(hgb > 0) {
              newState.hematocrit = getScoreFromValue(hgb * 3, [ // Approx Hct from Hgb
                  { score: '4', min: 60 }, { score: '2', min: 50, max: 59.9 },
                  { score: '1', min: 46, max: 49.9 }, { score: '0', min: 30, max: 45.9 },
                  { score: '2', min: 20, max: 29.9 }, { score: '4', max: 19.9 }
              ], false);
            }
            
            newState.wbc = getScoreFromValue(Number(patientData.labs.wbc), [
                { score: '4', min: 40 }, { score: '2', min: 20, max: 39.9 },
                { score: '1', min: 15, max: 19.9 }, { score: '0', min: 3, max: 14.9 },
                { score: '2', min: 1, max: 2.9 }, { score: '4', max: 0.9 }
            ], false);
        }
        
        if (patientData.vitalSigns) {
            newState.temperature = getScoreFromValue(Number(patientData.vitalSigns.temperature), [
                { score: '4', min: 41 }, { score: '3', min: 39, max: 40.9 },
                { score: '1', min: 38.5, max: 38.9 }, { score: '0', min: 36, max: 38.4 },
                { score: '1', min: 34, max: 35.9 }, { score: '2', min: 32, max: 33.9 },
                { score: '3', min: 30, max: 31.9 }, { score: '4', max: 29.9 }
            ], false);
            newState.map = getScoreFromValue(Number(patientData.vitalSigns.map), [
                { score: '4', min: 160 }, { score: '3', min: 130, max: 159 },
                { score: '2', min: 110, max: 129 }, { score: '0', min: 70, max: 109 },
                { score: '2', min: 50, max: 69 }, { score: '4', max: 49 }
            ], false);
            newState.heartRate = getScoreFromValue(Number(patientData.vitalSigns.heartRate), [
                { score: '4', min: 180 }, { score: '3', min: 140, max: 179 },
                { score: '2', min: 110, max: 139 }, { score: '0', min: 70, max: 109 },
                { score: '2', min: 55, max: 69 }, { score: '3', min: 40, max: 54 },
                { score: '4', max: 39 }
            ], false);
            newState.respiratoryRate = getScoreFromValue(Number(patientData.vitalSigns.respiratoryRate), [
                { score: '4', min: 50 }, { score: '3', min: 35, max: 49 },
                { score: '1', min: 25, max: 34 }, { score: '0', min: 12, max: 24 },
                { score: '1', min: 10, max: 11 }, { score: '2', min: 6, max: 9 },
                { score: '4', max: 5 }
            ], false);
            if(patientData.vitalSigns.gcs) {
                 const gcsValue = Number(patientData.vitalSigns.gcs);
                 if (!isNaN(gcsValue) && gcsValue >= 3 && gcsValue <= 15) {
                    newState.gcs = String(gcsValue);
                }
            }
        }
        setApacheState(newState);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, patientData]);

  const calculateSofaScore = () => {
    return Object.values(sofaState).reduce((sum, value) => sum + Number(value), 0);
  };

  const calculateApacheScore = () => {
    const score = Object.values(apacheState).reduce((sum, value) => {
        if(value === apacheState.gcs) return sum; // GCS is handled separately
        return sum + Number(value);
    }, 0);
    // The GCS score is subtracted from 15 to get the points.
    const gcsPoints = 15 - Number(apacheState.gcs);
    return score + gcsPoints;
  };

  const handleCalculate = () => {
    const score = scoreType === 'sofa' ? calculateSofaScore() : calculateApacheScore();
    onScoreCalculated(scoreType, score);
    onOpenChange(false);
  };
  
  const handleCancel = () => {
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
            <SelectItem value="0">&lt;= 44 years</SelectItem>
            <SelectItem value="2">45-54 years</SelectItem>
            <SelectItem value="3">55-64 years</SelectItem>
            <SelectItem value="5">65-74 years</SelectItem>
            <SelectItem value="6">&gt;= 75 years</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="History of Severe Organ Insufficiency" id="apache-chronic" value={apacheState.chronicHealth} onValueChange={v => handleApacheChange('chronicHealth', v)}>
            <SelectItem value="0">No history</SelectItem>
            <SelectItem value="2">Non-operative or emergency post-operative</SelectItem>
            <SelectItem value="5">Elective post-operative</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Rectal Temperature (°C)" id="apache-temp" value={apacheState.temperature} onValueChange={v => handleApacheChange('temperature', v)}>
            <SelectItem value="0">36 - 38.4</SelectItem>
            <SelectItem value="1">34 - 35.9 OR 38.5 - 38.9</SelectItem>
            <SelectItem value="2">32 - 33.9</SelectItem>
            <SelectItem value="3">30 - 31.9 OR 39 - 40.9</SelectItem>
            <SelectItem value="4">&lt;= 29.9 OR &gt;= 41</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Mean Arterial Pressure (mmHg)" id="apache-map" value={apacheState.map} onValueChange={v => handleApacheChange('map', v)}>
            <SelectItem value="0">70 - 109</SelectItem>
            <SelectItem value="2">50 - 69 OR 110 - 129</SelectItem>
            <SelectItem value="3">130 - 159</SelectItem>
            <SelectItem value="4">&lt;= 49 OR &gt;= 160</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Heart Rate (beats/min)" id="apache-hr" value={apacheState.heartRate} onValueChange={v => handleApacheChange('heartRate', v)}>
            <SelectItem value="0">70 - 109</SelectItem>
            <SelectItem value="2">55 - 69 OR 110 - 139</SelectItem>
            <SelectItem value="3">40 - 54 OR 140 - 179</SelectItem>
            <SelectItem value="4">&lt;= 39 OR &gt;= 180</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Respiratory Rate (breaths/min)" id="apache-rr" value={apacheState.respiratoryRate} onValueChange={v => handleApacheChange('respiratoryRate', v)}>
            <SelectItem value="0">12 - 24</SelectItem>
            <SelectItem value="1">10 - 11 OR 25 - 34</SelectItem>
            <SelectItem value="2">6 - 9</SelectItem>
            <SelectItem value="3">35 - 49</SelectItem>
            <SelectItem value="4">&lt;= 5 OR &gt;= 50</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Arterial pH" id="apache-ph" value={apacheState.arterialPh} onValueChange={v => handleApacheChange('arterialPh', v)}>
            <SelectItem value="0">7.33 - 7.49</SelectItem>
            <SelectItem value="1">7.5 - 7.59</SelectItem>
            <SelectItem value="2">7.25 - 7.32</SelectItem>
            <SelectItem value="3">7.15 - 7.24 OR 7.6 - 7.69</SelectItem>
            <SelectItem value="4">&lt; 7.15 OR &gt;= 7.7</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Serum Sodium (mmol/L)" id="apache-sodium" value={apacheState.serumSodium} onValueChange={v => handleApacheChange('serumSodium', v)}>
            <SelectItem value="0">130 - 149</SelectItem>
            <SelectItem value="1">150 - 154</SelectItem>
            <SelectItem value="2">120 - 129 OR 155 - 159</SelectItem>
            <SelectItem value="3">111 - 119 OR 160 - 179</SelectItem>
            <SelectItem value="4">&lt;= 110 OR &gt;= 180</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="Serum Potassium (mmol/L)" id="apache-potassium" value={apacheState.serumPotassium} onValueChange={v => handleApacheChange('serumPotassium', v)}>
            <SelectItem value="0">3.5 - 5.4</SelectItem>
            <SelectItem value="1">3 - 3.4 OR 5.5 - 5.9</SelectItem>
            <SelectItem value="2">2.5 - 2.9</SelectItem>
            <SelectItem value="3">6 - 6.9</SelectItem>
            <SelectItem value="4">&lt; 2.5 OR &gt;= 7</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label={getApacheCreatinineLabel()} id="apache-creatinine" value={apacheState.serumCreatinine} onValueChange={v => handleApacheChange('serumCreatinine', v)}>
            {units === 'mg/dL' ? (
                <>
                    <SelectItem value="0">&lt; 1.5</SelectItem>
                    <SelectItem value="2">1.5-1.9 (or Acute Renal Failure)</SelectItem>
                    <SelectItem value="3">2.0-3.4</SelectItem>
                    <SelectItem value="4">&gt;= 3.5</SelectItem>
                </>
            ) : (
                <>
                    <SelectItem value="0">&lt; 133</SelectItem>
                    <SelectItem value="2">133-176 (or Acute Renal Failure)</SelectItem>
                    <SelectItem value="3">177-308</SelectItem>
                    <SelectItem value="4">&gt;= 309</SelectItem>
                </>
            )}
        </SelectWithLabel>
        <SelectWithLabel label="Hematocrit (%)" id="apache-hct" value={apacheState.hematocrit} onValueChange={v => handleApacheChange('hematocrit', v)}>
            <SelectItem value="0">30 - 45.9</SelectItem>
            <SelectItem value="1">46 - 49.9</SelectItem>
            <SelectItem value="2">20 - 29.9 OR 50 - 59.9</SelectItem>
            <SelectItem value="4">&lt; 20 OR &gt;= 60</SelectItem>
        </SelectWithLabel>
        <SelectWithLabel label="White Blood Count (1000s)" id="apache-wbc" value={apacheState.wbc} onValueChange={v => handleApacheChange('wbc', v)}>
            <SelectItem value="0">3 - 14.9</SelectItem>
            <SelectItem value="1">1 - 2.9 OR 15 - 19.9</SelectItem>
            <SelectItem value="2">20 - 39.9</SelectItem>
            <SelectItem value="4">&lt; 1 OR &gt;= 40</SelectItem>
        </SelectWithLabel>
         <SelectWithLabel label="Glasgow Coma Score (GCS)" id="apache-gcs" value={apacheState.gcs} onValueChange={v => handleApacheChange('gcs', v)}>
            <SelectItem value="15">15</SelectItem>
            <SelectItem value="14">14</SelectItem>
            <SelectItem value="13">13</SelectItem>
            <SelectItem value="12">12</SelectItem>
            <SelectItem value="11">11</SelectItem>
            <SelectItem value="10">10</SelectItem>
            <SelectItem value="9">9</SelectItem>
            <SelectItem value="8">8</SelectItem>
            <SelectItem value="7">7</SelectItem>
            <SelectItem value="6">6</SelectItem>
            <SelectItem value="5">5</SelectItem>
            <SelectItem value="4">4</SelectItem>
            <SelectItem value="3">3</SelectItem>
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
          <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
          <Button type="button" onClick={handleCalculate}>Calculate & Apply</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


    