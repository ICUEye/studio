

'use client';

import { Eye } from 'lucide-react';
import Link from 'next/link';
import { ManageICUsButton } from './manage-icus-button';
import { usePathname } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();
  // Show manage button on the main ICUs page or on a specific ICU page
  const isIcuRelatedPage = /^\/icus(\/.*)?$/.test(pathname) || pathname === '/';

  return (
    <header className="bg-card border-b shadow-sm sticky top-0 z-40 print:hidden">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8 py-2">
        <div className="flex items-center gap-2 flex-nowrap shrink-0">
            <Link href="/icus" className="flex items-center gap-2 shrink-0">
                <Eye className="h-8 w-8 text-primary" />
                <h1 className="text-2xl font-bold text-primary font-headline hidden sm:block">
                    ICU Eye
                </h1>
            </Link>
        </div>
        <div className="flex items-center gap-4">
            {isIcuRelatedPage && <ManageICUsButton />}
        </div>
      </div>
    </header>
  );
}
