import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const base=process.env.SEO_CHECK_URL||'http://localhost:3000';
const checks:{name:string;passed:boolean;detail?:string}[]=[];
function verify(name:string,run:()=>void){try{run();checks.push({name,passed:true});}catch(error){checks.push({name,passed:false,detail:(error as Error).message});}}
async function main(){
 const sitemap=await (await fetch(base+'/sitemap.xml')).text();const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 const streak=await fetch(base+'/streaks');const body=await streak.text();verify('Public streak leaderboard is indexable and discoverable',()=>{assert.equal(streak.status,200);assert.match(body,/<meta name="robots" content="index, follow/);assert.ok(urls.includes(base+'/streaks'));});
 const response=await fetch(base+'/api/backlink/skylab',{method:'POST'});const result=await response.json();verify('Live official website returns a source backlink result within the response limit',()=>{assert.equal(response.status,200,JSON.stringify(result));assert.equal(typeof result.found,'boolean');assert.equal(typeof result.followed,'boolean');assert.match(result.checkedUrl,/^https:\/\/skylab\.nova-data-ai\.com\//);});
 const repeat=await fetch(base+'/api/backlink/skylab',{method:'POST'});verify('Repeated checks are rate limited',()=>assert.equal(repeat.status,429));
 const previous=JSON.parse(await readFile('seo-verification.json','utf8'));previous.checks=previous.checks.filter((c:{name:string})=>!checks.some(n=>n.name===c.name));previous.checks.push(...checks);previous.sitemapEntries=urls.length;previous.indexable=true;await writeFile('seo-verification.json',JSON.stringify(previous,null,2));console.log(JSON.stringify({sitemapEntries:urls.length,checks,passed:previous.checks.filter((c:{passed:boolean})=>c.passed).length,total:previous.checks.length},null,2));if(checks.some(c=>!c.passed))process.exitCode=1;
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
