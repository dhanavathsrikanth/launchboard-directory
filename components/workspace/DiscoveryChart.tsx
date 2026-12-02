'use client';
import { useState } from 'react';
import { Button } from '../ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

export function DiscoveryChart({series}:{series:{day:string;views:number;clicks:number}[]}) {
 const [visible,setVisible]=useState({views:true,clicks:true});
 const maximum=Math.max(1,...series.flatMap(r=>[visible.views?r.views:0,visible.clicks?r.clicks:0]));
 const format=(day:string)=>new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
 return <div className="ws-chart"><div className="ws-chart-toolbar"><span>Daily activity <small>UTC</small></span><div>{(['views','clicks'] as const).map(key=><Button key={key} type="button" variant="ghost" size="sm" aria-pressed={visible[key]} onClick={()=>setVisible(v=>({...v,[key]:!v[key]}))}><i className={'ws-chart-key '+key}/>{key==='views'?'Views':'Clicks'}</Button>)}</div></div><div className="ws-chart-plot"><div className="ws-chart-axis" aria-hidden="true"><span>{maximum}</span><span>{Math.round(maximum/2)}</span><span>0</span></div><TooltipProvider delayDuration={80}><div className="ws-chart-bars" aria-label="Daily product views and website clicks">{series.map(r=><Tooltip key={r.day}><TooltipTrigger asChild><button type="button" className="ws-chart-day" aria-label={`${format(r.day)}: ${r.views} views, ${r.clicks} website clicks`}>{visible.views&&<span className="views" style={{height:`${r.views/maximum*100}%`}}/>}{visible.clicks&&<span className="clicks" style={{height:`${r.clicks/maximum*100}%`}}/>}</button></TooltipTrigger><TooltipContent side="top"><strong>{format(r.day)}</strong><p>{r.views} views · {r.clicks} clicks</p></TooltipContent></Tooltip>)}</div></TooltipProvider>{!visible.views&&!visible.clicks&&<p className="ws-chart-hidden">Select Views or Clicks to display activity.</p>}</div><div className="ws-chart-dates"><span>{format(series[0].day)}</span><span>{format(series[series.length-1].day)}</span></div></div>;
}
