'use client';
import { ArrowUpRight, CircleAlert, Mail } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function EmailDetails({ email }: { email: { recipient: string; subject: string; body: string; status: string; attempts: number; error: string | null; providerId: string | null } }) {
  const status = email.status === 'sent' ? 'Accepted by provider' : email.status === 'pending' ? 'Queued' : email.status;
  return <Sheet><SheetTrigger asChild><Button variant="ghost" size="icon-sm" className="rounded-full" aria-label={`View email: ${email.subject}`}><ArrowUpRight className="size-4"/></Button></SheetTrigger>
    <SheetContent className="gap-0 bg-white sm:max-w-lg">
      <SheetHeader className="border-b border-border p-6"><span className="mb-2 grid size-10 place-items-center rounded-md border border-border bg-slate-50"><Mail className="size-4 text-slate-500"/></span><SheetTitle className="text-xl font-semibold tracking-tight">Email details</SheetTitle><SheetDescription>Read the message and check its delivery status.</SheetDescription></SheetHeader>
      <ScrollArea className="min-h-0 flex-1"><div className="space-y-6 p-6">
        <div><Badge variant="outline" className={`mb-4 gap-1.5 rounded-md text-[11px] ${email.status === 'sent' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : email.status === 'failed' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}><span className="size-1.5 rounded-full bg-current"/>{status}</Badge><h3 className="break-words text-base font-medium leading-relaxed">{email.subject}</h3><p className="mt-2 break-all text-xs text-muted-foreground">To {email.recipient}</p></div>
        <Tabs defaultValue="message"><TabsList className="w-full"><TabsTrigger value="message">Message preview</TabsTrigger><TabsTrigger value="delivery">Delivery details</TabsTrigger></TabsList>
          <TabsContent value="message" className="pt-4"><p className="whitespace-pre-wrap break-words rounded-md border border-border bg-slate-50/60 p-5 text-sm leading-7 text-slate-600">{email.body}</p></TabsContent>
          <TabsContent value="delivery" className="space-y-5 pt-4"><dl className="divide-y divide-border rounded-md border border-border px-4 text-xs"><div className="flex justify-between gap-5 py-4"><dt className="text-muted-foreground">Status</dt><dd className="text-right font-medium">{status}</dd></div><div className="flex justify-between gap-5 py-4"><dt className="text-muted-foreground">Sending attempts</dt><dd className="tabular-nums">{email.attempts}</dd></div><div className="space-y-2 py-4"><dt className="text-muted-foreground">Provider reference</dt><dd className="break-all">{email.providerId || 'Not assigned yet'}</dd></div></dl>
            {email.error ? <Alert variant="destructive"><CircleAlert/><AlertTitle>Sending error</AlertTitle><AlertDescription className="break-words">{email.error}</AlertDescription></Alert> : <p className="text-xs leading-relaxed text-muted-foreground">{email.status === 'pending' ? 'This message is saved in the queue. It will be sent once an email sender is configured.' : 'Provider acceptance confirms the message was handed off. It does not confirm inbox delivery.'}</p>}
          </TabsContent>
        </Tabs>
      </div></ScrollArea>
    </SheetContent>
  </Sheet>;
}
