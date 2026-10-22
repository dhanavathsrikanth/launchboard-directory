import '../lib/env';
import {sql} from '../lib/db';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const base='http://localhost:3000';
const checks:{name:string;passed:boolean;detail?:string}[]=[];
async function verify(name:string,run:()=>Promise<void>){try{await run();checks.push({name,passed:true});}catch(e){checks.push({name,passed:false,detail:(e as Error).message});}}
async function main(){
 for(const path of ['/dashboard','/dashboard/products','/dashboard/analytics','/dashboard/streaks','/dashboard/profile','/dashboard/settings','/dashboard/notifications','/dashboard/directory-submissions','/dashboard/products/new'])await verify('Authentication required: '+path,async()=>{const r=await fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(30000)});assert.ok([303,307].includes(r.status));assert.match(r.headers.get('location')??'',/\/auth\/sign-in/);});
 const fixture=process.env.WORKSPACE_QA_PRODUCT_ID;
 if(fixture)await verify('Browser-created draft remains private after edit and resave',async()=>{const rows=await sql`select id,status,description from products where id=${fixture}::uuid and name='Launchboard dashboard QA draft'`;assert.equal(rows.length,1);assert.equal(rows[0].status,'draft');assert.match(String(rows[0].description),/Temporary private draft/);});
 const privateRows=await sql`select slug from products where status<>'approved'`;
 for(const p of privateRows)for(const path of ['/products/'+p.slug,'/api/badge/'+p.slug])await verify('Unpublished product is not publicly exposed: '+path,async()=>{const r=await fetch(base+path,{signal:AbortSignal.timeout(30000)});assert.equal(r.status,404);});
 await verify('Public discovery excludes all unpublished products',async()=>{const sitemap=await (await fetch(base+'/sitemap.xml')).text();for(const p of privateRows)assert.ok(!sitemap.includes('/products/'+p.slug));});
 await writeFile('dashboard-verification.json',JSON.stringify({checks},null,2));console.log(JSON.stringify({passed:checks.filter(c=>c.passed).length,total:checks.length,failures:checks.filter(c=>!c.passed)},null,2));if(checks.some(c=>!c.passed))process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
