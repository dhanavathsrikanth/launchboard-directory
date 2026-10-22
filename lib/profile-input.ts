export const profileFields=['firstName','lastName','headline','city','company','bio','country','website','twitter','github','linkedin','image'] as const;
export function safeWebUrl(value:string){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}}
export function safeProfileImage(value:string){return !value||(value.length<=500&&safeWebUrl(value))||(/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value)&&value.length<=300_000);}
export function readProfile(form:FormData):{data:Record<string,string>;username:string}|{error:string}{
 const data:Record<string,string>={};
 for(const key of profileFields){let value=String(form.get(key)??'').trim();if(key==='twitter'&&/^@?[a-zA-Z0-9_]{1,15}$/.test(value))value='https://x.com/'+value.replace(/^@/,'');
  const limit=key==='image'?300_000:key==='bio'?280:['website','twitter','github','linkedin'].includes(key)?500:80;
  if(value.length>limit)return {error:`${key} is too long.`};
  if(key==='image'&&!safeProfileImage(value))return {error:'Use a public image URL or upload a PNG, JPEG or WebP picture.'};
  if(['website','twitter','github','linkedin'].includes(key)&&value&&!safeWebUrl(value))return {error:`Enter a full http or https URL for ${key}.`};
  if(value&&['twitter','github','linkedin'].includes(key)){const u=new URL(value),host=u.hostname.toLowerCase().replace(/^www\./,'');if(key==='twitter'&&!['x.com','twitter.com'].includes(host)||key==='github'&&host!=='github.com'||key==='linkedin'&&(host!=='linkedin.com'||!/^\/(in|company)\/[^/]+/.test(u.pathname)))return {error:`Use an official ${key==='twitter'?'X (Twitter)':key==='github'?'GitHub':'LinkedIn profile or company'} URL.`};}
  data[key]=value;
 }
 const username=String(form.get('username')??'').trim().toLowerCase();if(username&&!/^[a-z0-9][a-z0-9-]{2,39}$/.test(username))return {error:'Use 3–40 lowercase letters, numbers, or hyphens for your username.'};
 return {data,username};
}
