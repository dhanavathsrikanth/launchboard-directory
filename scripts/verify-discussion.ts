import assert from 'node:assert/strict';

const base=process.env.DISCUSSION_QA_URL ?? 'http://localhost:3002';
const productId='800e792a-faf1-4f11-8289-5b39df89a247';
async function main() {
  const response=await fetch(`${base}/api/discussion?productId=${productId}`);
  assert.equal(response.status,200);
  const data=await response.json();
  const root=data.posts.find((post:{body:string})=>post.body.startsWith('The updated product page brings screenshots'));
  assert.ok(root,'Browser-created image post persists.');
  assert.equal(root.images.length,1);
  assert.ok(root.likes>=1,'Browser like persists.');
  assert.ok(root.replies>=1,'Browser reply persists.');
  assert.equal(root.liked,false,'Anonymous reader does not inherit another user’s like.');
  const replies=await (await fetch(`${base}/api/discussion?productId=${productId}&parentId=${root.id}`)).json();
  assert.ok(replies.posts.some((post:{body:string;parentId:string})=>post.body.startsWith('Images belong directly') && post.parentId===root.id));
  const image=await fetch(`${base}/api/discussion/images/${root.images[0].id}`);
  assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/webp');assert.equal(image.headers.get('x-content-type-options'),'nosniff');
  const payload=JSON.stringify({ids:[root.id]});
  const forbidden=await fetch(`${base}/api/discussion/views`,{method:'POST',headers:{'content-type':'application/json'},body:payload});assert.equal(forbidden.status,403);
  const first=await fetch(`${base}/api/discussion/views`,{method:'POST',headers:{origin:base,'content-type':'application/json'},body:payload});
  const cookie=first.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
  assert.deepEqual((await first.json()).recorded,[root.id]);
  const repeat=await fetch(`${base}/api/discussion/views`,{method:'POST',headers:{origin:base,cookie:cookie!,'content-type':'application/json'},body:payload});assert.deepEqual((await repeat.json()).recorded,[]);
  assert.equal((await fetch(`${base}/api/discussion?productId=invalid`)).status,400);
  assert.equal((await fetch(`${base}/api/discussion?productId=${productId}&offset=-1`)).status,400);
  assert.equal((await fetch(`${base}/api/discussion?productId=395e6c35-7d3e-4fa5-8837-9e6bb7f2bc2c`)).status,404);
  console.log('PASS: persisted image post, reply, like, anonymous state, image delivery, origin protection, view deduplication and private-product access.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
