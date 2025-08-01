
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ScoreCalculatorDialogProps {
  scoreType: 'sofa' | 'apache';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScoreCalculated: (scoreType: 'sofa' | 'apache', score: number) => void;
}

const gcsOptions = Array.from({ length: 13 }, (_, i) => i + 3);

const InputWithLabel = ({label, id, ...props}: {label: string, id: string} & React.ComponentProps<typeof Input>) => (
    <div>
        <Label htmlFor={id}>{label}</Label>
        <Input id={id} type="number" {...props} />
    </div>
)

export function ScoreCalculatorDialog({ scoreType, open, onOpenChange, onScoreCalculated }: ScoreCalculatorDialogProps) {
  const [sofaState, setSofaState] = useState({
    pao2fio2: '',
    platelets: '',
    bilirubin: '',
    map: '',
    gcs: '15',
    creatinine: '',
    urineOutput: ''
  });
  const [apacheState, setApacheState] = useState({
    temperature: '', heartRate: '', meanArterialPressure: '', ph: '', respiratoryRate: '',
    sodium: '', potassium: '', creatinine: '', hematocrit: '', whiteBloodCellCount: '',
    glasgowComaScore: '15', age: '', hasChronicHealthProblems: false
  });

  const calculateSofaScore = () => {
    let score = 0;
    const getScore = (value: number, ranges: [number, number, number][]) => {
      for (const [min, max, points] of ranges) {
        if (value >= min && value <= max) return points;
      }
      return 0;
    };

    score += getScore(Number(sofaState.pao2fio2), [[0, 100, 4], [101, 200, 3], [201, 300, 2], [301, 400, 1], [401, Infinity, 0]]);
    score += getScore(Number(sofaState.platelets), [[0, 20, 4], [21, 50, 3], [51, 100, 2], [101, 150, 1], [151, Infinity, 0]]);
    score += getScore(Number(sofaState.bilirubin), [[12, Infinity, 4], [6, 11.9, 3], [2, 5.9, 2], [1.2, 1.9, 1], [0, 1.1, 0]]);
    // Hypotension score is more complex, this is a simplified version based on MAP
    score += getScore(Number(sofaState.map), [[0, 70, 1]]); // Simplified
    score += (15 - Number(sofaState.gcs));
    score += getScore(Number(sofaState.creatinine), [[5, Infinity, 4], [3.5, 4.9, 3], [2.0, 3.4, 2], [1.2, 1.9, 1], [0, 1.1, 0]]);
    score += getScore(Number(sofaState.urineOutput), [[0, 200, 4], [201, 500, 3], [501, Infinity, 0]]);


    return Math.round(score);
  };

  const calculateApacheScore = () => {
    let score = 0;
    const getScore = (value: number, ranges: [number, number, number][]) => {
      for (const [min, max, points] of ranges) {
        if (value >= min && value <= max) return points;
      }
      return 0;
    };

    score += getScore(Number(apacheState.temperature), [[41, 99, 4], [39, 40.9, 3], [38.5, 38.9, 1], [36, 38.4, 0], [34, 35.9, 1], [32, 33.9, 2], [30, 31.9, 3], [0, 29.9, 4]]);
    score += getScore(Number(apacheState.heartRate), [[180, 999, 4], [140, 179, 3], [110, 139, 2], [70, 109, 0], [55, 69, 2], [40, 54, 3], [0, 39, 4]]);
    score += getScore(Number(apacheState.meanArterialPressure), [[160, 999, 4], [130, 159, 3], [110, 129, 2], [70, 109, 0], [50, 69, 2], [0, 49, 4]]);
    score += getScore(Number(apacheState.ph), [[7.7, 9, 4], [7.6, 7.69, 3], [7.5, 7.59, 1], [7.33, 7.49, 0], [7.25, 7.32, 2], [7.15, 7.24, 3], [0, 7.14, 4]]);
    score += getScore(Number(apacheState.respiratoryRate), [[50, 99, 4], [35, 49, 3], [25, 34, 1], [12, 24, 0], [10, 11, 1], [6, 9, 2], [0, 5, 4]]);
    score += getScore(Number(apacheState.sodium), [[180, 999, 4], [160, 179, 3], [155, 159, 2], [150, 154, 1], [130, 149, 0], [120, 129, 2], [111, 119, 3], [0, 110, 4]]);
    score += getScore(Number(apacheState.potassium), [[7, 99, 4], [6, 6.9, 3], [5.5, 5.9, 1], [3.5, 5.4, 0], [3, 3.4, 1], [2.5, 2.9, 2], [0, 2.4, 4]]);
    score += getScore(Number(apacheState.creatinine), [[3.5, 99, 4], [2, 3.4, 3], [1.5, 1.9, 2], [0.6, 1.4, 0], [0, 0.5, 2]]);
    score += getScore(Number(apacheState.hematocrit), [[60, 99, 4], [50, 59.9, 2], [46, 49.9, 1], [30, 45.9, 0], [20, 29.9, 2], [0, 19.9, 4]]);
    score += getScore(Number(apacheState.whiteBloodCellCount), [[40, 99, 4], [20, 39.9, 2], [15, 19.9, 1], [3, 14.9, 0], [1, 2.9, 2], [0, 0.9, 4]]);
    score += (15 - Number(apacheState.glasgowComaScore));
    score += getScore(Number(apacheState.age), [[0, 44, 0], [45, 54, 2], [55, 64, 3], [65, 74, 5], [75, 999, 6]]);
    if (apacheState.hasChronicHealthProblems) score += 5;

    return Math.round(score);
  };

  const handleCalculate = () => {
    const score = scoreType === 'sofa' ? calculateSofaScore() : calculateApacheScore();
    onScoreCalculated(scoreType, score);
  };

  const handleSofaChange = (field: keyof typeof sofaState, value: string) => {
    setSofaState(s => ({ ...s, [field]: value }));
  };

  const handleApacheChange = (field: keyof typeof apacheState, value: string | boolean) => {
    setApacheState(s => ({ ...s, [field]: value }));
  };

  const renderSofaCalculator = () => (
    <ScrollArea className="h-96 pr-4">
      <div className="grid grid-cols-2 gap-4">
        <InputWithLabel label="PaO2/FiO2 ratio" id="pao2fio2" value={sofaState.pao2fio2} onChange={e => handleSofaChange('pao2fio2', e.target.value)} />
        <InputWithLabel label="Platelets (x10^3/µL)" id="platelets" value={sofaState.platelets} onChange={e => handleSofaChange('platelets', e.target.value)} />
        <InputWithLabel label="Bilirubin (mg/dL)" id="bilirubin" value={sofaState.bilirubin} onChange={e => handleSofaChange('bilirubin', e.target.value)} step="0.1" />
        <InputWithLabel label="Mean Arterial Pressure" id="map" value={sofaState.map} onChange={e => handleSofaChange('map', e.target.value)} />
        <div>
          <Label htmlFor="gcs-sofa">Glasgow Coma Score</Label>
          <Select value={sofaState.gcs} onValueChange={value => handleSofaChange('gcs', value)}>
              <SelectTrigger id="gcs-sofa"><SelectValue /></SelectTrigger>
              <SelectContent>
                  {gcsOptions.map(o => <SelectItem key={o} value={String(o)}>{o}</SelectItem>)}
              </SelectContent>
          </Select>
        </div>
        <InputWithLabel label="Creatinine (mg/dL)" id="creatinine-sofa" value={sofaState.creatinine} onChange={e => handleSofaChange('creatinine', e.target.value)} step="0.1" />
        <InputWithLabel label="Urine Output (mL/day)" id="urine-output" value={sofaState.urineOutput} onChange={e => handleSofaChange('urineOutput', e.target.value)} />
      </div>
    </ScrollArea>
  );

  const renderApacheCalculator = () => (
    <ScrollArea className="h-96 pr-4">
      <div className="grid grid-cols-2 gap-4">
        <InputWithLabel label="Temperature (°C)" id="temp" value={apacheState.temperature} onChange={e => handleApacheChange('temperature', e.target.value)} />
        <InputWithLabel label="Heart Rate" id="hr" value={apacheState.heartRate} onChange={e => handleApacheChange('heartRate', e.target.value)} />
        <InputWithLabel label="Mean Arterial Pressure" id="map" value={apacheState.meanArterialPressure} onChange={e => handleApacheChange('meanArterialPressure', e.target.value)} />
        <InputWithLabel label="pH" id="ph" value={apacheState.ph} onChange={e => handleApacheChange('ph', e.target.value)} step="0.01" />
        <InputWithLabel label="Respiratory Rate" id="rr" value={apacheState.respiratoryRate} onChange={e => handleApacheChange('respiratoryRate', e.target.value)} />
        <InputWithLabel label="Sodium (mmol/L)" id="sodium" value={apacheState.sodium} onChange={e => handleApacheChange('sodium', e.target.value)} />
        <InputWithLabel label="Potassium (mmol/L)" id="potassium" value={apacheState.potassium} onChange={e => handleApacheChange('potassium', e.target.value)} step="0.1" />
        <InputWithLabel label="Creatinine (mg/dL)" id="creatinine" value={apacheState.creatinine} onChange={e => handleApacheChange('creatinine', e.target.value)} step="0.1" />
        <InputWithLabel label="Hematocrit (%)" id="hct" value={apacheState.hematocrit} onChange={e => handleApacheChange('hematocrit', e.target.value)} step="0.1" />
        <InputWithLabel label="WBC (1000s)" id="wbc" value={apacheState.whiteBloodCellCount} onChange={e => handleApacheChange('whiteBloodCellCount', e.target.value)} step="0.1" />
        <InputWithLabel label="Age" id="age" value={apacheState.age} onChange={e => handleApacheChange('age', e.target.value)} />
        <div>
          <Label htmlFor="gcs">Glasgow Coma Score</Label>
          <Select value={apacheState.glasgowComaScore} onValueChange={value => handleApacheChange('glasgowComaScore', value)}>
              <SelectTrigger id="gcs"><SelectValue /></SelectTrigger>
              <SelectContent>
                  {gcsOptions.map(o => <SelectItem key={o} value={String(o)}>{o}</SelectItem>)}
              </SelectContent>
          </Select>
        </div>
        <div className="flex items-center space-x-2 col-span-2">
          <Checkbox id="chronic" checked={apacheState.hasChronicHealthProblems} onCheckedChange={checked => handleApacheChange('hasChronicHealthProblems', !!checked)} />
          <Label htmlFor="chronic">Chronic Health Problems</Label>
        </div>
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
