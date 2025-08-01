'use client';

import { Eye, Save } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import { usePathname } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();
  const isEditPage = pathname.startsWith('/icus/edit');
  const isIcuPage = pathname.startsWith('/icus/') && pathname.split('/').length > 2 && pathname !== '/icus/edit';

  return (
    <header className="bg-card border-b shadow-sm sticky top-0 z-40">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/icus" className="flex items-center gap-2">
          <Eye className="h-8 w-8 text-primary" />
          <h1 className="text-2xl font-bold text-primary font-headline">ICU Eye</h1>
        </Link>
        {isEditPage || isIcuPage ? (
          <Button asChild>
            <Link href="/icus">
              <Save className="mr-2 h-4 w-4" />
              Save & Close
            </Link>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href="/icus/edit">Manage ICUs</Link>
          </Button>
        )}
      </div>
    </header>
  );
}
