import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cachedLaunchBadge,requiresLaunchBadge} from '../lib/launch-badge-policy';
const now=Date.parse('2026-10-26T00:00:00Z');
test('only new free submissions require a badge; existing terms and trusted Premium are preserved',()=>{
 assert.equal(requiresLaunchBadge({},false),false);
 assert.equal(requiresLaunchBadge({submissionFlow:'scrolllaunch-v1'},false),true);
 assert.equal(requiresLaunchBadge({submissionFlow:'scrolllaunch-v1'},true),false);
});
test('badge checks expire, fail closed for a different URL, and reject forged dates',()=>{
 const checked={badgeCheckedAt:new Date(now-86400000).toISOString(),badgeWebsite:'https://example.com',badgeValid:true};
 assert.equal(cachedLaunchBadge(checked,'https://example.com',now),true);
 assert.equal(cachedLaunchBadge(checked,'https://new.example.com',now),null);
 assert.equal(cachedLaunchBadge({...checked,badgeCheckedAt:new Date(now-7*86400000).toISOString()},'https://example.com',now),null);
 assert.equal(cachedLaunchBadge({...checked,badgeCheckedAt:'bad'},'https://example.com',now),null);
 assert.equal(cachedLaunchBadge({...checked,badgeCheckedAt:new Date(now+1000).toISOString()},'https://example.com',now),null);
 assert.equal(cachedLaunchBadge({...checked,badgeValid:false,badgeCheckedAt:new Date(now-300000).toISOString()},'https://example.com',now),false);
 assert.equal(cachedLaunchBadge({...checked,badgeValid:false,badgeCheckedAt:new Date(now-600000).toISOString()},'https://example.com',now),null);
});
