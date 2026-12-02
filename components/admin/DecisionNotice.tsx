'use client';
import { useEffect } from 'react';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
const messages: Record<string,{title:string;description:string}>={
  approved:{title:'Product approved and published',description:'The maker has been notified in-app. A review email has been queued.'},
  rejected:{title:'Submission rejected',description:'Your reason is saved and shared with the maker in-app. A review email has been queued.'},
  'changes-requested':{title:'Changes requested',description:'Your feedback is saved. The maker can update the listing and submit it again.'},
  invalid:{title:'The decision could not be saved',description:'Open the submission and check its current status before trying again.'},
};
export function DecisionNotice({result}:{result?:string}){
  const value=result?messages[result]:null;
  useEffect(()=>{if(value){if(result==='invalid')toast.error(value.title,{id:`admin-decision-${result}`});else toast.success(value.title,{id:`admin-decision-${result}`});}},[result,value]);
  if(!value)return null;
  return <Alert role="status" variant={result==='invalid'?'destructive':'default'} className={result==='invalid'?'':'border-emerald-200 bg-emerald-50/70'}>{result==='invalid'?<CircleAlert/>:<CheckCircle2 className="text-emerald-700"/>}<AlertTitle>{value.title}</AlertTitle><AlertDescription>{value.description}</AlertDescription></Alert>;
}
