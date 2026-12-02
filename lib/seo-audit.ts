export type SeoCheck={id:string;name:string;pass:boolean;detail:string;fix:string;tool?:string};
export type SeoReport={url:string;status:number;score:number;title:string;description:string;h1:string[];canonical:string;checks:SeoCheck[];checkedAt:string};
export function decodeHtml(value:string){
 const named:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',hellip:'…',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',copy:'©',reg:'®'};
 return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(entity,key:string)=>{
  if(key[0]!=='#')return named[key.toLowerCase()]??entity;
  const code=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
  return code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):'�';
 });
}
function attr(tag:string,key:string){const m=new RegExp(`(?:\\s|^)${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,'i').exec(tag);return decodeHtml(m?.[1]??m?.[2]??m?.[3]??'');}
function text(html:string){return decodeHtml(html.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();}
export function buildSeoReport(page:{url:string;status:number;body:string;headers:Record<string,string|string[]|undefined>},robots:{status:number;body:string}|null):SeoReport{
 const title=text(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(page.body)?.[1]??'');
 const metas=[...page.body.matchAll(/<meta\b[^>]*>/gi)].map(m=>({name:(attr(m[0],'name')||attr(m[0],'property')).toLowerCase(),content:attr(m[0],'content')}));
 const meta=(name:string)=>metas.filter(m=>m.name===name).map(m=>m.content).join(', ');
 const description=meta('description');const h1=[...page.body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>text(m[1]));
 const canonicalTag=[...page.body.matchAll(/<link\b[^>]*>/gi)].find(m=>attr(m[0],'rel').toLowerCase().split(/\s+/).includes('canonical'));
 const canonical=canonicalTag?attr(canonicalTag[0],'href'):'';const lang=attr(/<html\b[^>]*>/i.exec(page.body)?.[0]??'','lang');
 const blocked=/(?:^|[\s,:])(?:noindex|none)(?:$|[\s,;])/i.test([meta('robots'),meta('googlebot'),String(page.headers['x-robots-tag']??'')].join(','));
 const sitemap=robots?.status===200&&/^\s*sitemap\s*:\s*https?:\/\/\S+/im.test(robots.body);
 const httpUrl=(value:string)=>{try{return /^https?:$/.test(new URL(value).protocol);}catch{return false;}};
 const tl=Array.from(title).length,dl=Array.from(description).length;
 const checks:SeoCheck[]=[
 {id:'https',name:'Secure connection',pass:page.url.startsWith('https://'),detail:'The final page uses HTTPS.',fix:'Serve the page over HTTPS.'},
 {id:'status',name:'Page is reachable',pass:page.status>=200&&page.status<300,detail:`The page returned HTTP ${page.status}.`,fix:'Return a successful HTTP status so search engines can read this page.'},
 {id:'title',name:'Page title',pass:tl>=30&&tl<=60,detail:title?`${tl} characters · recommended 30–60.`:'No title tag found.',fix:'Write a unique title of 30–60 characters, keeping the main topic near the start.',tool:'title-tag-generator'},
 {id:'description',name:'Meta description',pass:dl>=120&&dl<=160,detail:description?`${dl} characters · recommended 120–160.`:'No meta description found.',fix:'Write a description of 120–160 characters with one clear reason to visit.',tool:'meta-description'},
 {id:'h1',name:'One main heading',pass:h1.length===1,detail:`${h1.length} H1 heading${h1.length===1?'':'s'} found.`,fix:'Use one H1 that describes the page; use H2 and H3 for supporting sections.',tool:'heading-analyzer'},
 {id:'canonical',name:'Canonical URL',pass:httpUrl(canonical),detail:canonical||'No canonical URL found.',fix:'Add a canonical link to the preferred version of this page.',tool:'canonical-url-checker'},
 {id:'robots',name:'Indexing directives',pass:!blocked,detail:blocked?'A noindex or none directive was found.':'No noindex directive found in metadata or response headers.',fix:'Remove noindex from page metadata or X-Robots-Tag if this page should appear in search.'},
 {id:'og',name:'Social sharing preview',pass:!!meta('og:title')&&httpUrl(meta('og:image')),detail:!meta('og:image')?'Open Graph image is missing.':!meta('og:title')?'Open Graph title is missing.':'Open Graph title and image are present.',fix:'Add og:title and an absolute og:image URL so shared links have a useful preview.',tool:'open-graph'},
 {id:'viewport',name:'Mobile viewport',pass:!!meta('viewport'),detail:meta('viewport')||'No viewport meta tag found.',fix:'Add a viewport meta tag with width=device-width, initial-scale=1.'},
 {id:'lang',name:'Page language',pass:!!lang,detail:lang?`Document language: ${lang}.`:'No HTML lang attribute found.',fix:'Set the HTML lang attribute to the language of this page.'},
 {id:'sitemap',name:'Sitemap discovery',pass:!!sitemap,detail:sitemap?'Sitemap URL found in robots.txt.':robots===null?'Could not retrieve robots.txt.':`No sitemap reference found (HTTP ${robots.status}).`,fix:robots===null?'Check that robots.txt is publicly reachable, then run the audit again.':'Add a Sitemap: line with the absolute sitemap URL to robots.txt.',tool:'robots-txt-generator'}];
 return {url:page.url,status:page.status,score:Math.round(checks.filter(c=>c.pass).length/checks.length*100),title,description,h1,canonical,checks,checkedAt:new Date().toISOString()};
}
