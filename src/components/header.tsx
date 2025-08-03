
'use client';

import { Eye } from 'lucide-react';
import Link from 'next/link';

export default function Header({ icuName, children, actions }: { icuName?: string, children?: React.ReactNode, actions?: React.ReactNode }) {
  return (
    <header className="bg-card border-b shadow-sm sticky top-0 z-40 print:hidden">
      <div className="container mx-auto flex flex-col px-4 sm:px-6 lg:px-8 py-1 gap-y-1">
        <div className="flex h-14 items-center justify-between w-full">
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
            {actions && (
              <div className="flex items-center gap-2">
                {actions}
              </div>
            )}
        </div>
        {children && (
            <div className="flex items-center justify-end gap-2 w-full pb-1">
                {children}
            </div>
        )}
      </div>
    </header>
  );
}
