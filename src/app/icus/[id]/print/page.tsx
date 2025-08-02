
'use client';

import { getICUById } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ICU, Hall, Bed, Patient } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const getSofaScoreColor = (score: number | string | undefined | null): string => {
    const numericScore = Number(score);
    if (isNaN(numericScore)) return 'bg-gray-200';
    if (numericScore >= 10) return 'bg-red-500 text-white';
    if (numericScore >= 7) return 'bg-yellow-400 text-black';
    if (numericScore >= 0) return 'bg-green-500 text-white';
    return 'bg-gray-200';
};

const getApacheScoreColor = (score: number | string | undefined | null): string => {
    const numericScore = Number(score);
    if (isNaN(numericScore)) return 'bg-gray-200';
    if (numericScore > 24) return 'bg-red-500 text-white';
    if (numericScore >= 15) return 'bg-yellow-400 text-black';
    if (numericScore >= 0) return 'bg-green-500 text-white';
    return 'bg-gray-200';
};

const PatientRow = ({ bed }: { bed: Bed }) => {
    const patient = bed.patient;
    if (!patient) {
        let statusText = 'Empty';
        if (bed.isBooked) {
            statusText = 'Booked';
        } else if (bed.isUnavailable) {
            statusText = 'Unavailable';
        }

        return (
            <tr>
                <td className="border p-2">{bed.name}</td>
                <td className="border p-2 text-center" colSpan={10}>{statusText}</td>
            </tr>
        );
    }
    return (
        <tr>
            <td className="border p-2">{bed.name}</td>
            <td className="border p-2">{patient.name}</td>
            <td className="border p-2">{patient.id}</td>
            <td className="border p-2">{patient.age}</td>
            <td className="border p-2">{patient.gender}</td>
            <td className="border p-2">
                <div className={cn("p-1 text-center font-bold", getSofaScoreColor(patient.sofaScore))}>
                    {patient.sofaScore || 0}
                </div>
            </td>
            <td className="border p-2">
                 <div className={cn("p-1 text-center font-bold", getApacheScoreColor(patient.apacheScore))}>
                    {patient.apacheScore || 0}
                </div>
            </td>
            <td className="border p-2">{patient.diagnosis}</td>
            <td className="border p-2">{Array.isArray(patient.oxygenationType) ? patient.oxygenationType.join(', ') : ''}</td>
            <td className="border p-2">{patient.criticalValues}</td>
            <td className="border p-2">{patient.admissionDate ? new Date(patient.admissionDate).toLocaleDateString() : ''}</td>
        </tr>
    );
};

const HallSection = ({ hall }: { hall: Hall }) => {
    return (
        <div key={hall.id} className="mb-8 break-inside-avoid">
            <h2 className="text-2xl font-bold mb-2">{hall.name}</h2>
            <table className="w-full border-collapse text-xs">
                <thead>
                    <tr className="bg-gray-100">
                        <th className="border p-2 text-left">Bed</th>
                        <th className="border p-2 text-left">Patient Name</th>
                        <th className="border p-2 text-left">ID</th>
                        <th className="border p-2 text-left">Age</th>
                        <th className="border p-2 text-left">Gender</th>
                        <th className="border p-2 text-left">SOFA</th>
                        <th className="border p-2 text-left">APACHE II</th>
                        <th className="border p-2 text-left">Diagnosis</th>
                        <th className="border p-2 text-left">Oxygen</th>
                        <th className="border p-2 text-left">Critical</th>
                        <th className="border p-2 text-left">Admission</th>
                    </tr>
                </thead>
                <tbody>
                    {hall.beds.map(bed => <PatientRow key={bed.id} bed={bed} />)}
                </tbody>
            </table>
        </div>
    );
};


export default function PrintICUPage() {
    const params = useParams();
    const id = params.id as string;
    const [icu, setIcu] = useState<ICU | null>(null);
    const [isPrinting, setIsPrinting] = useState(false);

    useEffect(() => {
        if(id) {
            getICUById(id).then(icuData => {
                if (!icuData) {
                    notFound();
                }
                setIcu(icuData);
            });
        }
    }, [id]);

    const handlePrint = () => {
        setIsPrinting(true);
        setTimeout(() => {
            window.print();
            setIsPrinting(false);
        }, 100);
    };

    if (!icu) {
        return <div>Loading...</div>;
    }
    
    return (
        <div className="print-container bg-white text-black p-4">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
                <h1 className="text-3xl font-bold">{icu.name} - Summary</h1>
                <p className="text-lg">{new Date().toLocaleString()}</p>
            </div>
            
            {icu.halls && icu.halls.length > 0 ? (
                icu.halls.map(hall => <HallSection key={hall.id} hall={hall} />)
            ) : (
                <p>No halls found for this ICU.</p>
            )}

            {!isPrinting && (
                <div className="mt-8 text-center print-hidden">
                    <button 
                        onClick={handlePrint}
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                        Summary
                    </button>
                </div>
            )}
        </div>
    );
}
