'use client';

import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';

export function UIProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
      <Toaster
        theme="light"
        position="bottom-right"
        closeButton
        richColors
        offset={24}
        mobileOffset={{ bottom: 'calc(6rem + env(safe-area-inset-bottom))', left: 16, right: 16 }}
      />
    </MotionConfig>
  );
}
