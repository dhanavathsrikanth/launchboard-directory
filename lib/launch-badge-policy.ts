export function requiresLaunchBadge(data:Record<string,unknown>,premium:boolean){return data.submissionFlow==='scrolllaunch-v1'&&!premium;}
/** Successful checks last a week; failures retry after ten minutes. URL changes invalidate both. */
export function cachedLaunchBadge(data:Record<string,unknown>,website:string,now=Date.now()):boolean|null{
 if(typeof data.badgeCheckedAt!=='string'||data.badgeWebsite!==website||typeof data.badgeValid!=='boolean')return null;
 const age=now-Date.parse(data.badgeCheckedAt);
 if(!Number.isFinite(age)||age<0||age>=(data.badgeValid?7*86400000:600000))return null;
 return data.badgeValid;
}
