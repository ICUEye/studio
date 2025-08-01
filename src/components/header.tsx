
'use client';

import { ArrowLeft, Eye, Lock, LogOut, Settings } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { checkManagePassword, getICUById } from '@/lib/actions';
import { HallsBedsManagementDialog } from '@/app/icus/[id]/_components/halls-beds-management-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import type { ICU } from '@/lib/types';

function ManageICUsButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    const { success } = await checkManagePassword(password);
    if (success) {
      setError('');
      setPassword('');
      setIsOpen(false);
      router.push('/icus/edit');
    } else {
      setError('Incorrect password.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Manage ICUs</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center items-center">
          <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
            <Lock className="text-primary h-8 w-8" />
          </div>
          <DialogTitle className="text-2xl font-headline mt-4">Management Access</DialogTitle>
          <DialogDescription>Enter the password to manage ICUs.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAccess} className="space-y-4">
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            aria-label="Password for management access"
          />
          {error && <p className="text-sm text-destructive text-center">{error}</p>}
          <Button type="submit" className="w-full">Unlock</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}


export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [icu, setIcu] = useState<ICU | null>(null);

  const isEditPage = pathname.startsWith('/icus/edit');
  const icuId = pathname.startsWith('/icus/') && pathname.split('/')[2] !== 'edit' ? pathname.split('/')[2] : undefined;
  const accessLevel = searchParams.get('accessLevel');
  const isIcuPage = !!(icuId && accessLevel);

  useEffect(() => {
    async function fetchICU() {
      if (icuId) {
        const fetchedIcu = await getICUById(icuId);
        setIcu(fetchedIcu || null);
      } else {
        setIcu(null);
      }
    }
    fetchICU();
  }, [icuId]);


  const handleDialogClose = () => {
    router.refresh();
  }
  
  return (
    <header className="bg-card border-b shadow-sm sticky top-0 z-40">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
            <Link href="/icus" className="flex items-center gap-2">
                <Eye className="h-8 w-8 text-primary" />
                <h1 className="text-2xl font-bold text-primary font-headline hidden sm:block">
                    ICU Eye
                </h1>
            </Link>
             {isIcuPage && icu && <span className="text-xl font-semibold text-muted-foreground">/ {icu.name}</span>}
        </div>
        <div className="flex items-center gap-4">
            {isEditPage ? (
            <Button asChild variant="ghost" size="icon" onClick={() => router.back()}>
                <Link href="/icus">
                    <ArrowLeft />
                    <span className="sr-only">Back</span>
                </Link>
            </Button>
            ) : isIcuPage ? (
            <div className="flex items-center gap-2">
                {accessLevel === 'edit' && icuId && (
                    <HallsBedsManagementDialog icuId={icuId} onDialogClose={handleDialogClose}>
                         <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="outline" size="icon">
                                        <Settings className="h-4 w-4" />
                                        <span className="sr-only">Manage Halls & Beds</span>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Manage Halls & Beds</p>
                                </TooltipContent>
                            </Tooltip>
                         </TooltipProvider>
                    </HallsBedsManagementDialog>
                )}
                 <Button asChild variant="ghost" size="icon">
                    <Link href="/icus">
                        <LogOut />
                        <span className="sr-only">Logout</span>
                    </Link>
                </Button>
            </div>
            ) : (
                <ManageICUsButton />
            )}
        </div>
      </div>
    </header>
  );
}
