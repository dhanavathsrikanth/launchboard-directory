import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adminFilters, adminHref, waitingTime } from '../lib/admin-view';

test('admin query input accepts known states and sorts and bounds pagination',()=>{
  assert.deepEqual(adminFilters({status:'forged',sort:'DROP TABLE',page:'-42',q:'  Acme  '}),{status:'pending',sort:'oldest',page:1,search:'Acme'});
  assert.equal(adminFilters({status:'approved',page:'9999999'}).page,10000);
  assert.equal(adminFilters({status:'approved'}).sort,'newest');
  assert.equal(adminFilters({status:'all',sort:'name'}).sort,'name');
  assert.equal(adminFilters({q:'x'.repeat(200)}).search.length,100);
});
test('filter links encode maker input and preserve filters without injecting extra parameters',()=>{
  const url=new URL(adminHref({status:'approved',q:'Maker & sort=oldest',sort:'name',page:2}),'https://example.com');
  assert.equal(url.pathname,'/admin/products');
  assert.equal(url.searchParams.get('q'),'Maker & sort=oldest');
  assert.deepEqual(url.searchParams.getAll('sort'),['name']);
  assert.equal(url.searchParams.get('page'),'2');
});
test('queue age handles newly submitted products, hours, days, and future timestamps',()=>{
  const now=Date.parse('2026-10-24T12:00:00Z');
  assert.equal(waitingTime('2026-10-24T11:59:50Z',now),'Just submitted');
  assert.equal(waitingTime('2026-10-24T11:30:00Z',now),'30m waiting');
  assert.equal(waitingTime('2026-10-24T10:00:00Z',now),'2h waiting');
  assert.equal(waitingTime('2026-10-22T12:00:00Z',now),'2d waiting');
  assert.equal(waitingTime('2026-10-25T12:00:00Z',now),'Just submitted');
});
