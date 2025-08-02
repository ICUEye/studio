
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { HelpCircle } from 'lucide-react';

export function HelpDialog() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" className="h-full w-full px-2">
                <HelpCircle className="h-4 w-4" />
                <span className="sr-only">Help</span>
              </Button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>Help & Privacy</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DialogContent className="text-right" dir="rtl">
        <DialogHeader>
          <DialogTitle>تنبيه هام</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <p>
            جميع المعلومات الواردة في هذا الموقع تعتبر معلومات سرية وتُستخدم حصراً لغايات تسهيل سير العمل والقيام بالمهام المطلوبة. يُمنع بشكل قطعي تداول هذه المعلومات أو نشرها أو مشاركتها مع أي جهة خارجية من دون إذن مسبق وصريح من الجهة المعنية. إن أي استخدام غير مصرّح به يُعد انتهاكاً للسياسات المعتمدة ويُعرّض المخالف للمساءلة القانونية والإدارية.
          </p>
          <p className="font-semibold">
            د.عبيده ابوذوابه
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
