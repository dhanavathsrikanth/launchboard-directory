export const profileChecklist=[['firstName','First name'],['username','Username'],['headline','Headline'],['bio','Bio'],['country','Country'],['website','Personal website']] as const;
export function profileCompletion(data:Record<string,string>,username=''){
 const missing=profileChecklist.filter(([key])=>!(key==='username'?username:data[key])?.trim()).map(([,label])=>label);
 return {percent:Math.round((profileChecklist.length-missing.length)/profileChecklist.length*100),missing};
}
export function dateWindow(days:number,now=new Date()){
 const end=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
 return Array.from({length:days},(_,i)=>new Date(end-(days-1-i)*86400000).toISOString().slice(0,10));
}
export function dailyActivity(rows:{day:string;views:number;clicks:number}[],days:number,now=new Date()){
 const byDay=new Map(rows.map(r=>[r.day,r]));
 return dateWindow(days,now).map(day=>byDay.get(day)??{day,views:0,clicks:0});
}
export const streakMilestones=[{days:7,name:'First week',description:'A week of discovering and supporting makers.'},{days:15,name:'Building a habit',description:'Fifteen days of useful community participation.'},{days:30,name:'One month strong',description:'Thirty days of showing up for other makers.'},{days:60,name:'Community regular',description:'Two months of consistent participation.'},{days:90,name:'Ninety-day builder',description:'Ninety days of product discovery and feedback.'},{days:180,name:'Six-month supporter',description:'Half a year of supporting the maker community.'}];
export function csvCell(value:unknown){let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';}
