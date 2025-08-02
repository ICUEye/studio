
'use client';

import { Eye, ArrowLeft, LogOut, Info, Expand, Shrink, AlertTriangle, Search, Edit, ShieldAlert, Lock, Wrench } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { checkManagePassword, getICUById } from '@/lib/actions';
import type { ICU } from '@/lib/types';
import { IconMeaningDialog } from '@/app/icus/[id]/_components/icon-meaning-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';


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
          <DialogDescription>Enter the Master Password to manage ICUs.</DialogDescription>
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

function HeaderActions() {
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();

    const icuIdMatch = pathname.match(/^\/icus\/([a-zA-Z0-9]+)/);
    const icuId = icuIdMatch ? icuIdMatch[1] : null;

    const isIcusPage = pathname === '/icus';
    const accessLevel = searchParams.get('accessLevel');
    const isIcuPage = !!(icuId && accessLevel);
    const isIcusEditPage = pathname === '/icus/edit';
    const isIcuManagerPage = /^\/icus\/[a-zA-Z0-9]+\/edit$/.test(pathname);

    const viewMode = searchParams.get('view') || 'detailed';
    const isMinimized = viewMode === 'compact';
    const showCriticalOnly = searchParams.get('showCriticalOnly') === 'true';
    const showHighScoresOnly = searchParams.get('showHighScoresOnly') === 'true';
    const searchTerm = searchParams.get('search') || '';

    const [icu, setIcu] = useState<ICU | null>(null);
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


    const createQueryString = (name: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString())
        if (value) {
            params.set(name, value)
        } else {
            params.delete(name)
        }
        return params.toString()
    }

    const toggleViewMode = () => {
        router.replace(`${pathname}?${createQueryString('view', isMinimized ? 'detailed' : 'compact')}`);
    }

    const toggleCriticalFilter = () => {
        router.replace(`${pathname}?${createQueryString('showCriticalOnly', !showCriticalOnly ? 'true' : '')}`);
    }

     const toggleHighScoresFilter = () => {
        router.replace(`${pathname}?${createQueryString('showHighScoresOnly', !showHighScoresOnly ? 'true' : '')}`);
    }

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        router.replace(`${pathname}?${createQueryString('search', e.target.value)}`);
    }

    const hallFilterParams = searchParams.get('halls');
    
    const hallOptions = icu?.halls?.map(hall => ({ label: hall.name, value: hall.id })) || [];
    const hallFilter = hallFilterParams ? hallFilterParams.split(',') : hallOptions.map(h => h.value);

    const handleHallFilterToggle = (hallId: string) => {
        let newSelectedHalls: string[];
        const isCurrentlySelected = hallFilter.includes(hallId);

        if (isCurrentlySelected) {
        newSelectedHalls = hallFilter.filter((id) => id !== hallId);
        } else {
        newSelectedHalls = [...hallFilter, hallId];
        }
        
        if (newSelectedHalls.length === 0) {
        router.replace(`${pathname}?${createQueryString('halls', hallOptions.map(h => h.value).join(','))}`);
        } else {
        router.replace(`${pathname}?${createQueryString('halls', newSelectedHalls.join(','))}`);
        }
    };
    
    if(isIcuPage) {
        return (
            <div className="flex items-center gap-2">
                    <div className="relative w-full max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by patient name or ID..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                        className="pl-10"
                    />
                </div>
                {icu && icu.halls && icu.halls.length > 1 && (
                    <div className="flex items-center gap-1 rounded-md border bg-muted p-0.5">
                        {hallOptions.map(hall => (
                            <Button
                            key={hall.value}
                            variant={hallFilter.includes(hall.value) ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => handleHallFilterToggle(hall.value)}
                            className={cn("h-8 px-2", hallFilter.includes(hall.value) && "bg-primary text-primary-foreground hover:bg-primary/90")}
                            >
                            {hall.label}
                            </Button>
                        ))}
                    </div>
                )}
                    <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="outline" size="icon" onClick={toggleCriticalFilter} data-active={showCriticalOnly} className="data-[active=true]:border-destructive data-[active=true]:text-destructive">
                                <AlertTriangle className="h-4 w-4" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>{showCriticalOnly ? 'Show All Patients' : 'Show Critical Only'}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="outline" size="icon" onClick={toggleHighScoresFilter} data-active={showHighScoresOnly} className="data-[active=true]:border-destructive data-[active=true]:text-destructive">
                                <ShieldAlert className="h-4 w-4" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>{showHighScoresOnly ? 'Show All Patients' : 'Show High-Score Patients Only'}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="outline" size="icon" onClick={toggleViewMode}>
                                {isMinimized ? <Expand className="h-4 w-4" /> : <Shrink className="h-4 w-4" />}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>{isMinimized ? 'Detailed View' : 'Compact View'}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <IconMeaningDialog />
                 {accessLevel === 'edit' && icuId && (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button asChild variant="outline" size="icon">
                                    <Link href={`/icus/${icuId}/edit`}>
                                        <Wrench className="h-4 w-4" />
                                    </Link>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Edit Halls &amp; Beds</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                )}
                <Button asChild variant="ghost" size="icon">
                    <Link href="/icus">
                        <LogOut />
                        <span className="sr-only">Logout</span>
                    </Link>
                </Button>
            </div>
        )
    }

    if (isIcusPage) {
        return <ManageICUsButton />;
    }

    if (isIcusEditPage || isIcuManagerPage) {
        return (
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft />
                <span className="sr-only">Back</span>
            </Button>
        );
    }

    return null;
}


export default function Header() {
  const [icu, setIcu] = useState<ICU | null>(null);
  const pathname = usePathname();

  const icuIdMatch = pathname.match(/^\/icus\/([a-zA-Z0-9]+)/);
  const icuId = icuIdMatch ? icuIdMatch[1] : undefined;
  
  const isIcusEditPage = pathname === '/icus/edit';
  const isIcuManagerPage = /^\/icus\/[a-zA-Z0-9]+\/edit$/.test(pathname);
  const [mounted, setMounted] = React.useState(false);

  useEffect(() => {
    setMounted(true);
    async function fetchICU() {
        if (icuId) {
            const fetchedIcu = await getICUById(icuId);
            setIcu(fetchedIcu || null);
        } else {
            setIcu(null);
        }
    }
    fetchICU();
  }, [icuId, pathname]);

  if (!mounted) {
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
                </div>
                <div className="flex items-center gap-4">
                    <div className="h-10 w-32 rounded-md bg-muted animate-pulse" />
                </div>
            </div>
        </header>
    );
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
            {icu && !isIcusEditPage && !isIcuManagerPage && (
                <div className="flex items-center gap-2">
                <span className="text-muted-foreground">/</span>
                <h2 className="text-xl font-semibold text-foreground">{icu.name}</h2>
            </div>
            )}
            {icu && isIcuManagerPage && (
                 <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">/</span>
                    <h2 className="text-xl font-semibold text-foreground">ICU Manager: {icu.name}</h2>
                </div>
            )}
        </div>
        <div className="flex items-center gap-4">
            <HeaderActions />
        </div>
      </div>
    </header>
  );
}
