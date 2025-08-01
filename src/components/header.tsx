
'use client';

import { ArrowLeft, Eye, LogOut } from 'lucide-react';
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
        <div className="flex-1" />
        <div className="flex items-center gap-4">
            {isEditPage ? (
            <Button asChild variant="ghost" size="icon">
                <Link href="/icus">
                <ArrowLeft />
                <span className="sr-only">Back</span>
                </Link>
            </Button>
            ) : isIcuPage ? (
             <Button asChild variant="ghost" size="icon">
                <Link href="/icus">
                    <LogOut />
                    <span className="sr-only">Logout</span>
                </Link>
            </Button>
            ) : (
            <Button asChild variant="outline">
                <Link href="/icus/edit">Manage ICUs</Link>
            </Button>
            )}
        </div>
      </div>
    </header>
  );
}
