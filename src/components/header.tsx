
'use client';

import { Eye } from 'lucide-react';
import Link from 'next/link';

export default function Header({ icuName, children }: { icuName?: string, children?: React.ReactNode }) {
  return (
    <header className="bg-card border-b shadow-sm sticky top-0 z-40 print:hidden">
      <div className="container mx-auto flex h-auto min-h-16 items-center justify-between px-4 sm:px-6 lg:px-8 py-2 flex-wrap gap-y-2">
        <div className="flex items-center gap-2 flex-nowrap shrink-0">
            <Link href="/icus" className="flex items-center gap-2 shrink-0">
                <Eye className="h-8 w-8 text-primary" />
                <h1 className="text-2xl font-bold text-primary font-headline hidden sm:block">
                    ICU Eye
                </h1>
            </Link>
             {icuName && (
                <>
                    <div className="h-6 w-px bg-border mx-2 hidden sm:block"></div>
                    <h2 className="text-xl font-semibold text-foreground hidden sm:block">{icuName}</h2>
                </>
            )}
        </div>
        {children && (
            <div className="flex items-center gap-2 justify-end w-full sm:w-auto">
                {children}
            </div>
        )}
      </div>
    </header>
  );
}
