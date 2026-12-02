import { isoWeek, parseWeekKey, shiftWeek, weekKey, weekRange, weekStart, type Week } from './weeks';

export const FREE_LAUNCHES_PER_WEEK = 25;
export const LAUNCH_BOOKING_WEEKS = 52;
export type LaunchWeekOption = { key:string; label:string; remaining:number; full:boolean };

/** Validate real ISO weeks (including week-years at December/January boundaries). */
export function validLaunchWeek(value:unknown): Week | null {
 if(typeof value!=='string')return null;
 const parsed=parseWeekKey(value);
 return parsed&&weekKey(isoWeek(weekStart(parsed)))===weekKey(parsed)?parsed:null;
}
export function requestedLaunchWeek(value:unknown,now=new Date()):string {
 const current=isoWeek(now);
 if(value===undefined||value===null||value==='')return weekKey(current);
 const parsed=validLaunchWeek(value);
 if(!parsed)throw new Error('Choose a valid launch week.');
 const start=weekStart(parsed).getTime();
 if(start<weekStart(current).getTime()||start>weekStart(shiftWeek(current,LAUNCH_BOOKING_WEEKS-1)).getTime())throw new Error('Choose this week or a week within the next 12 months.');
 return weekKey(parsed);
}
/** Delayed reviews start at the current week; a full week rolls forward. */
export function launchCandidates(requested:unknown,now=new Date()):Week[] {
 const current=isoWeek(now),parsed=validLaunchWeek(requested);
 const start=parsed&&weekStart(parsed)>=weekStart(current)&&weekStart(parsed)<=weekStart(shiftWeek(current,LAUNCH_BOOKING_WEEKS-1))?parsed:current;
 return Array.from({length:LAUNCH_BOOKING_WEEKS},(_,i)=>shiftWeek(start,i));
}
export function launchWeekOptions(counts:{year:number;week:number;count:number}[],now=new Date()):LaunchWeekOption[] {
 const used=new Map(counts.map(row=>[weekKey(row),Number(row.count)]));
 return launchCandidates('',now).map((week,index)=>{
  const key=weekKey(week),remaining=Math.max(0,FREE_LAUNCHES_PER_WEEK-(used.get(key)??0));
  return {key,label:`${index===0?'This week · ':''}${weekRange(week)} · ${remaining} free slots`,remaining,full:remaining===0};
 });
}
export function hasLaunchStarted(key:string,now=new Date()):boolean {
 const week=validLaunchWeek(key);
 return !week||weekStart(week).getTime()<=now.getTime();
}
