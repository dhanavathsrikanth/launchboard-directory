import {decodeHtml} from './seo-audit';

export function escapeMarkup(value:string){return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));}
export function badgeMarkup(name:string,listing:string,badge:string){return `<a href="${escapeMarkup(listing)}" target="_blank" rel="noopener noreferrer"><img src="${escapeMarkup(badge)}" alt="${escapeMarkup(name)} on Launchboard" width="220" height="56" /></a>`;}
export function badgeMarkupVariant(name:string,listing:string,badge:string,width=250,height=56){return `<a href="${escapeMarkup(listing)}" target="_blank" rel="noopener noreferrer"><img src="${escapeMarkup(badge)}" alt="${escapeMarkup(name)} on Launchboard" width="${width}" height="${height}" /></a>`;}
function attr(tag:string,key:string){const m=new RegExp(`(?:\\s|^)${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,'i').exec(tag);return decodeHtml(m?.[1]??m?.[2]??m?.[3]??'');}
function destination(value:string,base:string){try{const u=new URL(value,base);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';return u.origin+u.pathname.replace(/\/+$/,'');}catch{return '';}}
export function inspectBacklink(html:string,pageUrl:string,listingUrl:string,robotsHeader=''){
 const source=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|template|textarea|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 const tags=source.match(/<[a-z][^>]*>/gi)??[];
 let base=pageUrl;const baseTag=tags.find(t=>/^<base\b/i.test(t));if(baseTag){try{base=new URL(attr(baseTag,'href'),pageUrl).href;}catch{}}
 const directives=tags.filter(t=>/^<meta\b/i.test(t)&&/^(robots|googlebot)$/i.test(attr(t,'name'))).map(t=>attr(t,'content')).join(',')+','+robotsHeader;
 const pageNofollow=/(?:^|[\s,:])(nofollow|none)(?:$|[\s,])/i.test(directives);
 const matches=tags.filter(t=>/^<a\b/i.test(t)&&destination(attr(t,'href'),base)===destination(listingUrl,pageUrl));
 return {found:matches.length>0,followed:!pageNofollow&&matches.some(t=>!/(?:^|\s)(nofollow|ugc|sponsored)(?:$|\s)/i.test(attr(t,'rel'))),pageNofollow,matches:matches.length};
}
