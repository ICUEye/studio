import { Eye } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';

export default function Header() {
  return (
    <header className="bg-card border-b shadow-sm sticky top-0 z-40">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/icus" className="flex items-center gap-2">
          <Eye className="h-8 w-8 text-primary" />
          <h1 className="text-2xl font-bold text-primary font-headline">ICU Eye</h1>
        </Link>
        <Button asChild variant="outline">
          <Link href="/icus/edit">Manage ICUs</Link>
        </Button>
      </div>
    </header>
  );
}
