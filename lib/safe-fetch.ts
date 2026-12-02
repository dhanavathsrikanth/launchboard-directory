import 'server-only';
import { lookup } from 'node:dns/promises';
import { Agent, request, type RequestOptions } from 'node:https';
import { isIP } from 'node:net';
import { publicAddress } from './network-policy';
import type { TLSSocket } from 'node:tls';
import { gunzipSync } from 'node:zlib';

type Certificate={subject:string;issuer:string;validFrom:string;validTo:string;daysRemaining:number;subjectAltName:string};
type FetchResult={url:string;status:number;headers:Record<string,string|string[]|undefined>;body:string;ms:number;certificate?:Certificate;chain:{url:string;status:number;ms:number}[]};

export async function publicHost(host:string){
 if(isIP(host)||host==='localhost'||!host.includes('.')||/\.(local|localhost|internal|test|invalid)$/i.test(host))throw new Error('Enter a public website hostname.');
 const addresses=await lookup(host,{all:true});
 if(!addresses.length||addresses.some(a=>!publicAddress(a.address)))throw new Error('Private and reserved network destinations are not supported.');
 // Prefer a native IPv4 answer when DNS64 also supplies synthesized IPv6.
 return addresses.find(address=>address.family===4) ?? addresses[0];
}
export async function safeFetch(value:string,redirects=0,options:{timeout?:number;maxBytes?:number;freshTLS?:boolean;binary?:boolean}={}):Promise<FetchResult>{
 const url=new URL(/^https?:\/\//i.test(value)?value:'https://'+value);
 if(url.protocol!=='https:'||url.username||url.password||(url.port&&url.port!=='443'))throw new Error('Use a public HTTPS URL on the standard port.');
 const address=await publicHost(url.hostname);
 const start=Date.now();
 const result=await new Promise<{status:number;headers:Record<string,string|string[]|undefined>;body:string;certificate?:Certificate}>((resolve,reject)=>{
  const req=request(url,{method:'GET',agent:options.freshTLS?new Agent({keepAlive:false,maxCachedSessions:0}):undefined,headers:{'user-agent':'LaunchboardTools/1.0','accept':'text/html,application/xml,text/plain,application/json','accept-encoding':'identity'},lookup:((_host:unknown,options:unknown,callback:Function)=>{if((options as {all?:boolean})?.all)callback(null,[address]);else callback(null,address.address,address.family);}) as RequestOptions['lookup']},res=>{
   const chunks:Buffer[]=[];let bytes=0;const cert=(res.socket as TLSSocket).getPeerCertificate();const certificate=cert?.valid_to?{subject:String(cert.subject?.CN??'Unknown'),issuer:String(cert.issuer?.CN??'Unknown'),validFrom:cert.valid_from,validTo:cert.valid_to,daysRemaining:Math.floor((Date.parse(cert.valid_to)-Date.now())/86400000),subjectAltName:cert.subjectaltname??''}:undefined;
   res.on('data',(chunk:Buffer)=>{bytes+=chunk.length;if(bytes>(options.maxBytes??2_000_000)){req.destroy(new Error('This response is too large. Try a smaller page or file.'));return;}chunks.push(chunk);});
   res.on('end',()=>{try{let body=Buffer.concat(chunks);if(res.headers['content-encoding']==='gzip'||url.pathname.endsWith('.gz'))body=gunzipSync(body,{maxOutputLength:options.maxBytes??2_000_000});resolve({status:res.statusCode??0,headers:res.headers,body:body.toString(options.binary?'base64':'utf8'),certificate});}catch{reject(new Error('The compressed response could not be read within the size limit.'));}});res.on('error',reject);
  });
  req.setTimeout(options.timeout??8000,()=>req.destroy(new Error('The website did not respond within the time limit.')));req.on('error',reject);req.end();
 });
 if([301,302,303,307,308].includes(result.status)&&typeof result.headers.location==='string'){
  if(redirects>=4)throw new Error('Too many redirects.');const next=await safeFetch(new URL(result.headers.location,url).href,redirects+1,options);return {...next,chain:[{url:url.href,status:result.status,ms:Date.now()-start-next.ms},...next.chain],ms:Date.now()-start};
 }
 return {...result,url:url.href,ms:Date.now()-start,chain:[{url:url.href,status:result.status,ms:Date.now()-start}]};
}
