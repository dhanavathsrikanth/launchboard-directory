import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FREE_LAUNCHES_PER_WEEK,hasLaunchStarted,launchCandidates,launchWeekOptions,requestedLaunchWeek,validLaunchWeek} from '../lib/launch-policy';
import {isoWeek,shiftWeek,weekKey,weekStart} from '../lib/weeks';

const now=new Date('2026-10-25T18:00:00Z');
test('free launch cap is shared weekly capacity and never reports negative slots',()=>{
 assert.equal(FREE_LAUNCHES_PER_WEEK,25);
 const options=launchWeekOptions([{year:2026,week:43,count:24},{year:2026,week:44,count:25},{year:2026,week:45,count:32}],now);
 assert.equal(options.length,52);assert.equal(options[0].remaining,1);
 assert.equal(options[1].full,true);assert.equal(options[2].remaining,0);assert.equal(options[3].remaining,25);
});
test('booking validates real ISO weeks, year rollover, past weeks and booking horizon',()=>{
 assert.equal(requestedLaunchWeek('',now),'2026-W43');
 assert.equal(requestedLaunchWeek('2026-w44',now),'2026-W44');
 for(const value of ['2026-W00','2026-W54','2025-W53','invalid','2026-W42','2099-W01'])assert.throws(()=>requestedLaunchWeek(value,now));
 assert.ok(validLaunchWeek('2026-W53'));assert.equal(validLaunchWeek('2025-W53'),null);
 assert.equal(weekStart({year:2027,week:1}).toISOString(),'2027-01-04T00:00:00.000Z');
 assert.equal(weekKey(shiftWeek({year:2026,week:53},1)),'2027-W01');
});
test('week start round trips correctly for every week across ISO year shapes',()=>{
 for(let year=2020;year<=2032;year++)for(let week=1;week<=52;week++)assert.deepEqual(isoWeek(weekStart({year,week})),{year,week});
});
test('delayed reviews start at current week and future preferences keep their order',()=>{
 assert.equal(weekKey(launchCandidates('2026-W40',now)[0]),'2026-W43');
 assert.equal(weekKey(launchCandidates('2026-W46',now)[0]),'2026-W46');
 assert.equal(weekKey(launchCandidates('2099-W01',now)[0]),'2026-W43');
});
test('engagement opens on Monday at midnight UTC and stays open after launch week',()=>{
 assert.equal(hasLaunchStarted('2026-W44',new Date('2026-10-25T23:59:59Z')),false);
 assert.equal(hasLaunchStarted('2026-W44',new Date('2026-10-26T00:00:00Z')),true);
 assert.equal(hasLaunchStarted('2026-W43',new Date('2026-11-01T00:00:00Z')),true);
});
