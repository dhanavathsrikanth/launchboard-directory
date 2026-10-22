import {apiData} from '@/lib/public-api';
import {SITE} from '@/lib/site';
export async function GET(){return Response.json({site:SITE.name,generatedAt:new Date().toISOString(),leaderboard:await apiData('leaderboard',{limit:20}),products:await apiData('search',{limit:30}),api:SITE.url+'/v1'});}
