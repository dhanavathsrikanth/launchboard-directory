'use client';
import { startTransition, useActionState, useRef, useState } from 'react';
import { Check, CircleAlert, Loader2, MessageSquareText, Send, X } from 'lucide-react';
import { reviewProduct } from '@/lib/actions/products';
import { moderationInput, type ModerationDecision } from '@/lib/moderation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

const decisions = {
  approve: { title: 'Approve and publish', description: 'Publishes the product page and confirms its preferred launch week. Full or elapsed weeks move to the next available week; each week allows 25 free launches.', icon: Check },
  request_changes: { title: 'Request changes', description: 'The product will stay private. The maker will receive your feedback and can update and resubmit.', icon: MessageSquareText },
  reject: { title: 'Reject submission', description: 'This submission will be marked rejected and kept private. The maker will receive your reason.', icon: X },
};
export function ReviewDecisionForm({productId,emailEnabled=false,revisionUpdatedAt}:{productId:string;emailEnabled?:boolean;revisionUpdatedAt?:string}){
  const [state,action,pending]=useActionState(reviewProduct,null);
  const [reason,setReason]=useState('');
  const [error,setError]=useState('');
  const [decision,setDecision]=useState<ModerationDecision|null>(null);
  const reasonRef=useRef<HTMLTextAreaElement>(null);
  function choose(value:ModerationDecision){
    const parsed=moderationInput.safeParse({productId,decision:value,reason});
    if(!parsed.success){setError(parsed.error.issues[0]?.message??'Check the feedback.');reasonRef.current?.focus();return;}
    setError('');setDecision(value);
  }
  function confirm(){
    if(!decision||pending)return;
    const data=new FormData();data.set('productId',productId);data.set('decision',decision);data.set('reason',reason.trim());if(revisionUpdatedAt)data.set('revisionUpdatedAt',revisionUpdatedAt);
    startTransition(()=>action(data));setDecision(null);
  }
  const chosen=decision?{...decisions[decision],description:revisionUpdatedAt?(decision==='approve'?'The approved update will replace the current listing. The product URL and launch history stay the same.':'Your feedback will be sent to the maker. The current approved listing stays live; the proposed changes will not be published.'):decisions[decision].description}:null;
  return <><Card className="gap-0 overflow-hidden border-slate-300 py-0"><CardHeader className="border-b border-border bg-slate-50/60 p-5"><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-amber-700"><span className="size-1.5 rounded-full bg-amber-500"/>Awaiting your decision</div><CardTitle className="text-base">{revisionUpdatedAt?'Review proposed update':'Review this product'}</CardTitle><CardDescription className="text-xs leading-relaxed">Make sure the listing is accurate, useful, and ready for people to discover.</CardDescription></CardHeader><CardContent className="space-y-5 p-5"><div className="space-y-2.5"><Label htmlFor="review-reason" className="text-xs">Feedback to the maker</Label><Textarea ref={reasonRef} id="review-reason" name="reason" value={reason} onChange={event=>{setReason(event.target.value);setError('');}} rows={6} maxLength={1000} disabled={pending} aria-invalid={Boolean(error||state?.error)} aria-describedby={`review-reason-help${error||state?.error?' review-error':''}`} placeholder="What works well? What needs to change? Be specific so the maker knows what to do next." className="resize-y bg-white text-sm leading-relaxed shadow-none"/><div id="review-reason-help" className="flex justify-between gap-3 text-[10px] text-muted-foreground"><span>Required for rejection or changes. Minimum 10 characters.</span><span className="shrink-0 tabular-nums">{reason.length}/1,000</span></div></div>{(error||state?.error)&&<Alert variant="destructive" id="review-error" role="alert"><CircleAlert/><AlertDescription>{error||state?.error}</AlertDescription></Alert>}<div className="grid gap-2"><Button type="button" disabled={pending} onClick={()=>choose('approve')} className="w-full justify-between">{pending?<><Loader2 className="animate-spin"/>Saving decision…</>:<>Approve and publish<Check/></>}</Button><Button type="button" variant="outline" disabled={pending} onClick={()=>choose('request_changes')} className="w-full justify-between bg-white">Request changes<MessageSquareText/></Button><Button type="button" variant="ghost" disabled={pending} onClick={()=>choose('reject')} className="w-full justify-between text-red-700 hover:bg-red-50 hover:text-red-800">Reject submission<X/></Button></div><Separator/><p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground"><Send className="mt-0.5 size-3.5 shrink-0"/>{emailEnabled?'Your decision and feedback are shared in-app and queued for email delivery.':'The maker receives your feedback in-app. Email stays queued until sender setup is complete.'}</p></CardContent></Card><AlertDialog open={Boolean(decision)} onOpenChange={open=>{if(!open)setDecision(null);}}><AlertDialogContent className="bg-white"><AlertDialogHeader><AlertDialogTitle>{chosen?.title}?</AlertDialogTitle><AlertDialogDescription>{chosen?.description}</AlertDialogDescription></AlertDialogHeader>{reason.trim()&&<div className="max-h-48 overflow-y-auto rounded-lg border bg-slate-50 p-4"><p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Your feedback</p><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{reason.trim()}</p></div>}<AlertDialogFooter><AlertDialogCancel>Go back</AlertDialogCancel><AlertDialogAction variant={decision==='reject'?'destructive':'default'} onClick={confirm} disabled={pending}>{chosen?.title}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>;
}
