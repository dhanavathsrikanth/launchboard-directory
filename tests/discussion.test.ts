import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discussionInput } from '../lib/discussion-input';

const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const base={productId:'800e792a-faf1-4f11-8289-5b39df89a247',parentId:null,body:'Useful feedback',images:[]};
test('discussion accepts text, image-only posts and replies while trimming text',()=>{
  assert.equal(discussionInput.parse({...base,body:'  Hello  '}).body,'Hello');
  assert.equal(discussionInput.safeParse({...base,body:'',images:[{data:png,alt:'Screenshot'}]}).success,true);
  assert.equal(discussionInput.safeParse({...base,parentId:base.productId}).success,true);
});
test('discussion rejects blank posts, forged ids, links and overlong content',()=>{
  for(const value of [{...base,body:'   '},{...base,productId:'x'},{...base,parentId:'other-post'},{...base,body:'www.example.com'},{...base,body:'https://example.com'},{...base,body:'a'.repeat(2001)}])assert.equal(discussionInput.safeParse(value).success,false);
});
test('discussion allows only bounded uploaded raster images, with four-image and alt-text limits',()=>{
  for(const data of ['https://example.com/image.png','data:image/svg+xml;base64,PHN2Zz4=','data:video/mp4;base64,AAAA',png+'x'.repeat(110000)])assert.equal(discussionInput.safeParse({...base,images:[{data,alt:''}]}).success,false);
  assert.equal(discussionInput.safeParse({...base,images:Array(5).fill({data:png,alt:''})}).success,false);
  assert.equal(discussionInput.safeParse({...base,images:[{data:png,alt:'a'.repeat(201)}]}).success,false);
});
