export function publicSiteConfig(env:{NEXT_PUBLIC_SITE_URL?:string;SITE_INDEXING?:string;VERCEL_ENV?:string;NODE_ENV?:string}){
 const configured=env.NEXT_PUBLIC_SITE_URL?.trim();const origin=new URL(configured||'http://localhost:3000');
 if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password)throw new Error('NEXT_PUBLIC_SITE_URL must be an HTTP(S) origin without credentials.');
 const local=['localhost','127.0.0.1','[::1]'].includes(origin.hostname);
 if((env.VERCEL_ENV==='production'||env.NODE_ENV==='production')&&(!configured||origin.protocol!=='https:'||local))throw new Error('Set NEXT_PUBLIC_SITE_URL to your public HTTPS domain before deploying production.');
 const indexable=env.SITE_INDEXING==='true'?true:env.SITE_INDEXING==='false'?false:!local&&env.VERCEL_ENV!=='preview';
 return {url:origin.origin,indexable};
}
