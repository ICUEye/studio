
'use client';

import { ArrowLeft, Eye, Lock, LogOut, Settings } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { checkManagePassword, getICUById } from '@/lib/actions';
import { HallsBedsManagementDialog } from '@/app/icus/[id]/_components/halls-beds-management-dialog';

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

function HallsBedsManagementButton({ icuId, onDialogClose }: { icuId: string; onDialogClose: () => void; }) {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showManagementDialog, setShowManagementDialog] = useState(false);

  const handleAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    const icu = await getICUById(icuId);
    if (password === icu?.managementPassword) {
      setError('');
      setPassword('');
      setIsOpen(false);
      setShowManagementDialog(true);
    } else {
      setError('Incorrect password.');
    }
  };
  
  const handleDialogClose = () => {
    setShowManagementDialog(false);
    onDialogClose();
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="icon">
            <Settings className="h-4 w-4" />
            <span className="sr-only">Manage Halls & Beds</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="text-center items-center">
            <DialogTitle className="text-2xl font-headline mt-4">Enter Password</DialogTitle>
            <DialogDescription>
                To manage halls & beds.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAccess} className="space-y-4">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoFocus
              aria-label="Password for Halls and Beds Management"
            />
            {error && <p className="text-sm text-destructive text-center">{error}</p>}
            <Button type="submit" className="w-full">Access</Button>
          </form>
        </DialogContent>
      </Dialog>
      {/* This is a controlled version of the dialog, that opens after password check */}
      {showManagementDialog && <HallsBedsManagementDialog icuId={icuId} onDialogClose={handleDialogClose} />}
    </>
  );
}

export default function Header() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const isEditPage = pathname.startsWith('/icus/edit');
  const isIcuPage = pathname.startsWith('/icus/') && pathname.split('/').length > 2 && pathname !== '/icus/edit';
  const icuId = isIcuPage ? pathname.split('/')[2] : null;
  const accessLevel = searchParams.get('accessLevel');
  
  const handleManagementDialogClose = () => {
    // This is a bit of a hack to force a re-render of the page
    // A more robust solution might involve a global state manager
    router.refresh();
  };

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
            <Button asChild variant="ghost" size="icon" onClick={() => router.back()}>
                <Link href="/icus">
                    <ArrowLeft />
                    <span className="sr-only">Back</span>
                </Link>
            </Button>
            ) : isIcuPage ? (
            <div className="flex items-center gap-2">
                 {accessLevel === 'edit' && icuId && (
                   <HallsBedsManagementButton icuId={icuId} onDialogClose={handleManagementDialogClose} />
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

