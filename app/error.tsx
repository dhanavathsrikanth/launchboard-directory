"use client";
import Link from 'next/link';
import { RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function ErrorPage({reset}:{error:Error & {digest?:string};reset:()=>void}) {
 return <Card className="mx-5 my-8 border-slate-200 shadow-none"><CardContent className="flex flex-col items-center px-6 py-8 text-center"><span className="mb-5 grid size-12 place-items-center rounded-xl border border-amber-100 bg-amber-50 text-amber-600"><TriangleAlert className="size-5"/></span><h1 className="text-xl font-semibold tracking-tight">This page couldn’t load</h1><p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500">Try loading it again. If the problem continues, return to the product directory.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Button onClick={reset} size="sm"><RefreshCw className="size-3.5"/>Try again</Button><Button asChild variant="outline" size="sm"><Link href="/products">Browse products</Link></Button></div></CardContent></Card>;
}
