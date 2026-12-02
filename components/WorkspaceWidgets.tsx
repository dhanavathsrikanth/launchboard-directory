'use client';
import { Button } from '@/components/ui/button';
import {useEffect,useState} from 'react';
import {csvCell} from '@/lib/workspace-view';
export function UtcCountdown(){
 const [remaining,setRemaining]=useState('Midnight UTC');
 useEffect(()=>{const tick=()=>{const now=new Date(),seconds=Math.floor((Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+1)-now.getTime())/1000);setRemaining([Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')+' UTC');};tick();const timer=setInterval(tick,1000);return ()=>clearInterval(timer);},[]);
 return <span className="workspace-clock">Resets in {remaining}</span>;
}
export function AnalyticsExport({rows,days}:{rows:{name:string;status:string;views:number;clicks:number;upvotes:number;reviews:number;aiFetches?:number;liveRetrievals?:number;mcpApi?:number;readinessScore?:number|null}[];days:number}){
 function download(){const csv=[['Product','Status',`Views (${days} days)`,`Website clicks (${days} days)`,'Upvotes (all time)','Reviews (all time)',`AI & agent fetches (${days} days)`,`Live AI retrievals (${days} days)`,`MCP & API reads (${days} days)`,'AI readiness score'],...rows.map(r=>[r.name,r.status,r.views,r.clicks,r.upvotes,r.reviews,r.aiFetches??0,r.liveRetrievals??0,r.mcpApi??0,r.readinessScore??''])].map(r=>r.map(csvCell).join(',')).join('\r\n');const href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=href;a.download=`launchboard-analytics-${days}-days.csv`;a.click();URL.revokeObjectURL(href);}
 return <Button variant="outline" type="button" onClick={download} disabled={!rows.length} className="button-secondary">Export CSV</Button>;
}
