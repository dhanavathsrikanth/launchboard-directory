import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function main(){
  const env=readFileSync('.env.local','utf8');
  for(const line of env.split(/\r?\n/)){const match=/^([A-Z0-9_]+)=(.*)$/.exec(line);if(match&&!process.env[match[1]])process.env[match[1]]=match[2];}
  const test=readFileSync('.env.review-test.local','utf8');
  const url=/^REVIEW_TEST_DATABASE_URL=(.+)$/m.exec(test)?.[1]?.trim();
  assert.ok(url);
  assert.notEqual(new URL(url).hostname.replace('-pooler',''),new URL(process.env.DATABASE_URL!).hostname.replace('-pooler',''),'Only use the isolated review test branch.');
  process.env.DATABASE_URL=url;
  const {sql}=await import('../lib/db');
  const {createSubmission}=await import('../lib/db/writes');
  const allow=(process.env.ADMIN_EMAILS??'').split(',').map(value=>value.trim().toLowerCase()).filter(Boolean);
  const user=(await sql`select id,name from neon_auth."user" where lower(email)=any(${allow}::text[]) limit 1`)[0];
  assert.ok(user,'The isolated branch must contain the signed-in admin.');
  const fixtures:Record<string,string>={};
  for(const decision of ['approve','request_changes','reject']){
    fixtures[decision]=await createSubmission({name:`Admin UI check · ${decision}`,tagline:'An isolated product used to verify the admin review interface.',description:'This test product exists only on the review test branch. Use it to check feedback validation, decision confirmation, notifications, and moderation states.',website:'https://example.com',logoUrl:'',pricingType:'free',categoryIds:[],makerId:String(user.id),makerName:String(user.name),status:'pending',extra:{platforms:['Web'],tags:['UI verification'],seoTitle:'Admin interface verification'}});
  }
  writeFileSync('.env.admin-ui-check.local',Object.entries(fixtures).map(([key,value])=>`${key.toUpperCase()}_PRODUCT_ID=${value}`).join('\n')+'\n');
  console.log(JSON.stringify(fixtures));
}
main().catch(error=>{console.error(error instanceof Error?error.message:'UI fixture setup failed');process.exitCode=1;});
