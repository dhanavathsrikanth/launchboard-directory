'use client';
import { CircleAlert, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
export default function AdminError({reset}:{error:Error;reset:()=>void}){return <Alert variant="destructive"><CircleAlert/><AlertTitle>We couldn’t load this part of the workspace</AlertTitle><AlertDescription className="space-y-4"><p>Your saved submissions and review decisions are still in the database. Refresh this view to try again.</p><Button onClick={reset} variant="outline" size="sm"><RefreshCw/>Try again</Button></AlertDescription></Alert>;}
