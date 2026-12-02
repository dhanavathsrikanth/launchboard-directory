import type {Metadata} from 'next';
import {SITE} from './site';

export const PRIMARY_TOPIC='startup product directory';
export function absoluteUrl(path='/'){return new URL(path,SITE.url+'/').href;}
export function pageMetadata(title:string,description:string,path:string,options:{image?:string;article?:boolean;modified?:string}={}):Metadata{
 const url=absoluteUrl(path);const image=options.image&&/^https?:\/\//i.test(options.image)?options.image:absoluteUrl('/social-card');
 return {title,description,alternates:{canonical:url},robots:{index:SITE.indexable,follow:true,'max-image-preview':'large','max-snippet':-1,'max-video-preview':-1},openGraph:{title,description,url,siteName:SITE.name,type:options.article?'article':'website',...(options.modified?{modifiedTime:options.modified}:{}),images:[{url:image}]},twitter:{card:'summary_large_image',title,description,images:[image]}};
}
export function jsonLd(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');}
export function breadcrumbs(items:{name:string;path:string}[]){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,name:item.name,item:absoluteUrl(item.path)}))};}
export function itemList(items:{name:string;path:string}[],name:string){return {'@context':'https://schema.org','@type':'ItemList',name,numberOfItems:items.length,itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,name:item.name,url:absoluteUrl(item.path)}))};}
export function faqSchema(items:readonly (readonly [string,string])[]){return {'@context':'https://schema.org','@type':'FAQPage',mainEntity:items.map(([question,answer])=>({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}))};}
// Reviewed catalog entries receive ordinary links. Paid ad surfaces remain qualified.
export const LISTING_LINK_REL='noopener noreferrer';
export const SPONSORED_LINK_REL='sponsored noopener noreferrer';
