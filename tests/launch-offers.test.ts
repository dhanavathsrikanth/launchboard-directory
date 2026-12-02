import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EMPTY_ADDONS,LAUNCH_OFFERS,launchQuote,offerSelection,readLaunchOrder} from '../lib/launch-offers';
import {productInput,draftInput} from '../lib/product-input';
const base={name:'Acme',tagline:'Useful software',website:'https://example.com',logoUrl:'https://example.com/logo.png',pricingType:'free',categoryIds:[]};
test('submission essentials match the reference and optional descriptions/categories remain optional',()=>{
 assert.equal(productInput.safeParse(base).success,true);
 assert.equal(productInput.safeParse({...base,logoUrl:''}).success,false);
 assert.equal(productInput.safeParse({...base,tagline:'a'.repeat(81)}).success,false);
 assert.equal(productInput.safeParse({...base,description:'',tagline:'a'.repeat(80)}).success,true);
 assert.equal(productInput.safeParse({...base,categoryIds:Array(4).fill('213c769f-4db3-45cc-82b1-8ff812ea1274')}).success,false);
 assert.equal(draftInput.safeParse({...base,logoUrl:'',tagline:'',website:''}).success,true);
});
test('bundles reproduce the reference prices and removal recalculates totals',()=>{
 for(const offer of ['premium','growth','takeover'] as const){const selection=offerSelection(offer);assert.equal(launchQuote(selection.premium,selection.addons),LAUNCH_OFFERS[offer].price);}
 assert.equal(launchQuote(false,EMPTY_ADDONS),0);
 assert.equal(launchQuote(false,{...EMPTY_ADDONS,sidebar:true}),29);
});
test('the server recomputes quotes, rejects forged options, and never grants paid status from a form',()=>{
 const form=new FormData();form.set('launchTier','premium');form.set('price','0');form.set('premium','true');
 assert.equal(readLaunchOrder(form).total,39);
 form.set('launchTier','free');assert.equal(readLaunchOrder(form).total,0);
 form.set('launchAddons','{"directories":"unknown"}');assert.throws(()=>readLaunchOrder(form));
 form.set('launchAddons','{"sidebar":"false"}');assert.throws(()=>readLaunchOrder(form));
});
