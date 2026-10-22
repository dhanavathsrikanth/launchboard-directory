export function publicSiteConfig(env:{NEXT_PUBLIC_SITE_URL?:string;SITE_INDEXING?:string;VERCEL_ENV?:string}){
 const configured=env.NEXT_PUBLIC_SITE_URL;const origin=new URL(configured||'http://localhost:3000');
 if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password)throw new Error('NEXT_PUBLIC_SITE_URL must be an HTTP(S) origin without credentials.');
 return {url:origin.origin,indexable:true};
}
