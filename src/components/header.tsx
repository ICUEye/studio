

'use client';

import { Eye, ArrowLeft, LogOut, Info, Expand, Shrink, AlertTriangle, Search, Edit, ShieldAlert, Lock, Wrench, Save, FileText, X } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import React, { useState, useEffect, useRef } from 'react';
import { getICUById } from '@/lib/actions';
import type { ICU } from '@/lib/types';
import { IconMeaningDialog } from '@/app/icus/[id]/_components/icon-meaning-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { cn } from '@/lib/utils';
import { Input } from './ui/input';
import { ManageICUsButton } from './manage-icus-button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { HelpDialog } from '@/app/icus/[id]/_components/help-dialog';

function SearchDialog() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
    const [isOpen, setIsOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setSearchTerm(searchParams.get('search') || '');
    }, [searchParams]);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                inputRef.current?.focus();
            }, 100);
        }
    }, [isOpen]);

    const createQueryString = (name: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString())
        if (value) {
            params.set(name, value)
        } else {
            params.delete(name)
        }
        return params.toString()
    }

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.replace(`${pathname}?${createQueryString('search', searchTerm)}`);
        setIsOpen(false);
    };

    const clearSearch = () => {
        setSearchTerm('');
        router.replace(`${pathname}?${createQueryString('search', '')}`);
        setIsOpen(false);
    }
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="icon" className="h-9 w-9 px-2">
                                <Search className="h-4 w-4" />
                            </Button>
                        </DialogTrigger>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Search Patient</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Search Patient</DialogTitle>
                    <DialogDescription>
                        Enter a patient name or ID to search.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSearch}>
                    <div className="grid flex-1 gap-2">
                        <Label htmlFor="search-input" className="sr-only">
                            Search
                        </Label>
                        <div className="relative">
                             <Input
                                ref={inputRef}
                                id="search-input"
                                placeholder="Patient name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            {searchTerm && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                                    onClick={() => setSearchTerm('')}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                    <DialogFooter className="mt-4">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">Cancel</Button>
                        </DialogClose>
                        {searchTerm && (
                            <Button type="button" variant="secondary" onClick={clearSearch}>Clear Search</Button>
                        )}
                        <Button type="submit">Search</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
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
    const isLoginPage = pathname === '/login';

    const viewMode = searchParams.get('view') || 'detailed';
    const isMinimized = viewMode === 'compact';
    const showCriticalOnly = searchParams.get('showCriticalOnly') === 'true';
    const showHighSofaOnly = searchParams.get('showHighSofaOnly') === 'true';
    const showHighApacheOnly = searchParams.get('showHighApacheOnly') === 'true';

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

    const toggleHighSofaFilter = () => {
        router.replace(`${pathname}?${createQueryString('showHighSofaOnly', !showHighSofaOnly ? 'true' : '')}`);
    }

    const toggleHighApacheFilter = () => {
        router.replace(`${pathname}?${createQueryString('showHighApacheOnly', !showHighApacheOnly ? 'true' : '')}`);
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
            <div className="flex flex-col gap-2 items-end w-full">
                <div className="flex items-center gap-2 flex-nowrap justify-end">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="outline" size="icon" onClick={toggleViewMode} className="h-9 w-9 px-2">
                                    {isMinimized ? <Expand className="h-4 w-4" /> : <Shrink className="h-4 w-4" />}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>{isMinimized ? 'Detailed View' : 'Compact View'}</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button asChild variant="outline" size="icon" className="h-9 w-9 px-2">
                                    <Link href={`/icus/${icuId}/print?${searchParams.toString()}`}>
                                        <FileText className="h-4 w-4" />
                                    </Link>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Summary</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <div className="h-9 w-9">
                        <IconMeaningDialog />
                    </div>
                    <div className="h-9 w-9">
                        <HelpDialog />
                    </div>
                     {accessLevel === 'edit' && icuId && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button asChild variant="outline" size="icon" className="h-9 w-9 px-2">
                                        <Link href={`/icus/${icuId}/edit?password=${icu?.supervisorPassword}`}>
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
                    <Button asChild variant="destructive" size="icon" className="h-9 w-9 px-2">
                        <Link href="/icus">
                            <LogOut />
                            <span className="sr-only">Logout</span>
                        </Link>
                    </Button>
                </div>
                <div className="flex items-center gap-2 flex-nowrap justify-end w-full overflow-x-auto">
                    <SearchDialog />
                    {icu && icu.halls && icu.halls.length > 1 && (
                        <div className="flex items-center gap-1 rounded-md border bg-muted p-0.5">
                            {hallOptions.map(hall => (
                                <Button
                                key={hall.value}
                                variant={hallFilter.includes(hall.value) ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => handleHallFilterToggle(hall.value)}
                                className={cn("h-9 px-3", hallFilter.includes(hall.value) && "bg-primary text-primary-foreground hover:bg-primary/90")}
                                >
                                {hall.label}
                                </Button>
                            ))}
                        </div>
                    )}
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="outline" size="icon" onClick={toggleCriticalFilter} data-active={showCriticalOnly} className="h-9 w-9 px-2 data-[active=true]:border-destructive data-[active=true]:text-destructive">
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
                                <Button variant="outline" size="sm" onClick={toggleHighSofaFilter} data-active={showHighSofaOnly} className="h-9 data-[active=true]:border-destructive data-[active=true]:text-destructive">
                                    SOFA &gt; 9
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>{showHighSofaOnly ? 'Show All SOFA Scores' : 'Show SOFA > 9 Only'}</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                     <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="outline" size="sm" onClick={toggleHighApacheFilter} data-active={showHighApacheOnly} className="h-9 data-[active=true]:border-destructive data-[active=true]:text-destructive">
                                    APACHE &gt; 24
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>{showHighApacheOnly ? 'Show All APACHE Scores' : 'Show APACHE > 24 Only'}</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>
            </div>
        )
    }

    if (isIcusPage) {
        return <ManageICUsButton />;
    }

    if (isIcusEditPage || isLoginPage) {
        return (
            <div className="flex-1 justify-end flex">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                    <span className="sr-only">Back</span>
                </Button>
            </div>
        );
    }
    
    if (isIcuManagerPage) {
        return (
            <div className="flex-1 justify-end flex">
                <Button variant="outline" onClick={() => {
                    router.back();
                    setTimeout(() => {
                        window.location.reload();
                    }, 200);
                }}>
                    <Save className="mr-2 h-4 w-4" />
                    Save & Close
                </Button>
            </div>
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
  const isLoginPage = pathname === '/login';
  const isPrintPage = pathname.endsWith('/print');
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
        <header className="bg-card border-b shadow-sm sticky top-0 z-40 print:hidden">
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

  if (isPrintPage) {
      return null;
  }

  return (
    <header className="bg-card border-b shadow-sm sticky top-0 z-40 print:hidden">
      <div className="container mx-auto flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-2">
        <div className="flex items-start justify-between w-full">
            <div className="flex items-center gap-2 flex-nowrap shrink-0">
                <Link href="/icus" className="flex items-center gap-2 shrink-0">
                    <Eye className="h-8 w-8 text-primary" />
                    <h1 className="text-2xl font-bold text-primary font-headline hidden sm:block">
                        ICU Eye
                    </h1>
                </Link>
                {icu && !isIcusEditPage && !isIcuManagerPage && !isLoginPage && (
                    <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">/</span>
                    <h2 className="text-xl font-semibold text-foreground whitespace-nowrap">{icu.name}</h2>
                </div>
                )}
                 {isLoginPage && (
                     <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">/</span>
                        <h2 className="text-xl font-semibold text-foreground whitespace-nowrap">Admin Login</h2>
                    </div>
                )}
                 {isIcusEditPage && (
                     <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">/</span>
                        <h2 className="text-xl font-semibold text-foreground whitespace-nowrap">ICU Management</h2>
                    </div>
                )}
                {icu && isIcuManagerPage && (
                     <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">/</span>
                        <h2 className="text-xl font-semibold text-foreground whitespace-nowrap">ICU Manager: {icu.name}</h2>
                    </div>
                )}
            </div>
            <div className="flex items-center gap-4">
                <HeaderActions />
            </div>
        </div>
      </div>
    </header>
  );
}

    
