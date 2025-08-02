
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info, UtensilsCrossed, Biohazard, Clock, AirVent, ArrowRightLeft } from 'lucide-react';
import { NoVasopressorsIcon, NoAnticoagulantIcon } from './shared-icons';
import { cn } from '@/lib/utils';

const iconList = [
    { icon: NoVasopressorsIcon, text: 'Not on Vasopressors', color: 'text-orange-500' },
    { icon: NoAnticoagulantIcon, text: 'Not on Anticoagulant', color: 'text-blue-500' },
    { icon: UtensilsCrossed, text: 'Not on Feeding', color: 'text-indigo-500' },
    { icon: Biohazard, text: 'Isolation Required', color: 'text-yellow-500' },
    { icon: Clock, text: 'Details not updated in 24 hours', color: 'text-red-500' },
    { icon: AirVent, text: 'On ventilator for long time', color: 'text-purple-500' },
    { icon: ArrowRightLeft, text: 'Can be Transfer', color: 'text-green-500' },
];

export function IconMeaningDialog() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" className="h-full w-full px-2">
                <Info className="h-4 w-4" />
                <span className="sr-only">Icon Meanings</span>
              </Button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>Icon Meanings</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Icon Meanings</DialogTitle>
          <DialogDescription>
            Here is a list of the icons and what they represent.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
            {iconList.map(({ icon: Icon, text, color }, index) => (
                <div key={index} className="flex items-center gap-4">
                    <div className={cn("h-8 w-8 flex items-center justify-center rounded-full bg-muted", color)}>
                        <Icon />
                    </div>
                    <span className="font-medium">{text}</span>
                </div>
            ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

    
