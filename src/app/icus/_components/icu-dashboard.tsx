
'use client';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import type { ICU } from '@/lib/types';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function IcuCard({ icu }: { icu: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>}) {
    return (
        <Link href={`/icus/${icu.id}`}>
            <Card className="hover:shadow-xl transition-shadow duration-300 cursor-pointer">
                <CardHeader>
                    <CardTitle>{icu.name}</CardTitle>
                </CardHeader>
            </Card>
        </Link>
    );
}

export function ICUDashboard({ icus }: { icus: Omit<ICU, 'halls' | 'peekPassword' | 'editPassword' | 'supervisorPassword'>[] }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {icus.map((icu) => (
                <IcuCard key={icu.id} icu={icu} />
            ))}
        </div>
    );
}
