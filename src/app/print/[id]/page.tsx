
'use client';

import { useEffect, useState } from 'react';
import { getSummary } from '@/lib/actions';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';

type SummaryData = {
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
} | null;


export default function SummaryPage({ params }: { params: { id: string } }) {
    const [summary, setSummary] = useState<SummaryData>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSummary = async () => {
            setLoading(true);
            const data = await getSummary(params.id);
            if (!data) {
                notFound();
            }
            setSummary(data);
            setLoading(false);
        };

        fetchSummary();
    }, [params.id]);
    
    useEffect(() => {
        if (!loading && summary) {
            setTimeout(() => window.print(), 500);
        }
    }, [loading, summary]);

    if (loading) {
        return <div className="p-10 text-center">Loading summary...</div>;
    }

    if (!summary) {
        return notFound();
    }

    return (
        <div className="print-container p-4">
            <header className="mb-8 print:hidden">
                <h1 className="text-3xl font-bold">{summary.icuName} - Summary</h1>
                <p>This is a printable summary of the current ICU status.</p>
                <Button onClick={() => window.print()} className="mt-4">Print</Button>
            </header>
            
            <div className="block print:hidden mb-4 border-b pb-4">
                 <h2 className="text-2xl font-bold mb-4 print:text-center">{summary.icuName} - Summary</h2>
                 <p>Date: {new Date().toLocaleDateString()}</p>
            </div>


            <div className="space-y-6">
                {summary.halls.map((hall, hallIndex) => (
                    <div key={hallIndex} className="break-after-page">
                        <h3 className="text-xl font-semibold border-b-2 border-black pb-2 mb-4">{hall.hallName}</h3>
                        <table className="w-full border-collapse text-xs">
                            <thead>
                                <tr className="bg-gray-200">
                                    <th className="border p-2 w-8">Bed</th>
                                    <th className="border p-2">Patient Name & ID</th>
                                    <th className="border p-2 w-10">Age/Sex</th>
                                    <th className="border p-2 w-20">Admission</th>
                                    <th className="border p-2">Diagnosis</th>
                                    <th className="border p-2">SOFA</th>
                                    <th className="border p-2">APACHE</th>
                                    <th className="border p-2">Oxygenation</th>
                                    <th className="border p-2">Plan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {hall.beds.map((bed, bedIndex) => (
                                    <tr key={bedIndex} className="even:bg-gray-50">
                                        <td className="border p-2 font-bold text-center">{bed.bedName}</td>
                                        {bed.status === 'Occupied' ? (
                                            <>
                                                <td className="border p-2">
                                                    <div className="font-semibold">{bed.patientName}</div>
                                                    <div>{bed.patientId}</div>
                                                </td>
                                                <td className="border p-2 text-center">{bed.age}/{bed.gender?.[0]}</td>
                                                <td className="border p-2 text-center">{bed.admissionDate ? new Date(bed.admissionDate).toLocaleDateString() : ''}</td>
                                                <td className="border p-2">{bed.diagnosis}</td>
                                                <td className="border p-2 text-center">{bed.sofaScore ?? 'N/A'}</td>
                                                <td className="border p-2 text-center">{bed.apacheScore ?? 'N/A'}</td>
                                                <td className="border p-2">{bed.oxygenation}</td>
                                                <td className="border p-2">{bed.plan}</td>
                                            </>
                                        ) : (
                                            <td colSpan={8} className="border p-2 text-center text-gray-500">{bed.status}</td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))}
            </div>
             <div className="hidden print:block fixed bottom-0 w-full text-center p-2 text-xs">
                Generated on: {new Date().toLocaleString()}
            </div>
        </div>
    );
}

