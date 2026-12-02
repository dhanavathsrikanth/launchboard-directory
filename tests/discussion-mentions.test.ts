import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mentionTokens, mentionedHandles, activeMention, insertMention, discussionRecipients } from '../lib/discussion-mentions';
import { discussionInput } from '../lib/discussion-input';

test('mentions match full public handles, deduplicate case and ignore email addresses and invalid partial handles',()=>{
  const body='Hi @Maker-one, (@OTHER). Again @maker-one. mail@maker-one.com @ab @bad_name @josé @'+'x'.repeat(41);
  assert.deepEqual(mentionedHandles(body),['maker-one','other']);
  assert.deepEqual(mentionTokens(body).map(token=>body.slice(token.start,token.end)),['@Maker-one','@OTHER','@maker-one']);
});
test('mention insertion replaces the active token at the caret without losing surrounding text',()=>{
  const body='Ask @mak-er about images';
  const range=activeMention(body,8)!;
  assert.equal(range.query,'mak');
  assert.deepEqual(insertMention(body,range,'maker'),{body:'Ask @maker about images',caret:11});
  assert.equal(activeMention('mail@maker',10),null);
  assert.equal(activeMention('hello @',7)?.query,'');
});
test('notification recipients are unique and exclude the author and missing users',()=>{
  assert.deepEqual(discussionRecipients('self',['maker','maker','self',null,undefined,'reply','mentioned','reply']),['maker','reply','mentioned']);
});
test('discussion limits mention fanout and rejects a reply target without a parent conversation',()=>{
  const base={productId:'800e792a-faf1-4f11-8289-5b39df89a247',parentId:null,images:[]};
  assert.equal(discussionInput.safeParse({...base,body:Array.from({length:11},(_,i)=>'@maker-'+i).join(' ')}).success,false);
  assert.equal(discussionInput.safeParse({...base,body:'@maker '.repeat(11)}).success,true);
  assert.equal(discussionInput.safeParse({...base,body:'Reply',replyToId:base.productId}).success,false);
  assert.equal(discussionInput.safeParse({...base,parentId:base.productId,body:'Reply',replyToId:base.productId}).success,true);
});
