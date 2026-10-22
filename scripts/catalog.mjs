const [command='leaderboard',value='']=process.argv.slice(2);
const origin=process.env.LAUNCHBOARD_URL||'http://localhost:3000';
const path=command==='search'?'/v1/search?q='+encodeURIComponent(value):command==='product'?'/v1/products/'+encodeURIComponent(value):'/v1/leaderboard';
const response=await fetch(origin+path);
if(!response.ok)throw new Error('Catalog request failed: '+response.status);
console.log(JSON.stringify(await response.json(),null,2));
