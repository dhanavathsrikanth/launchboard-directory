export const LAUNCH_OFFERS = {
 premium:{name:'Premium',price:39,description:'Everything a launch needs to stand out.',features:['Gold verified badge and priority placement','Launch story on /blog with 4+ dofollow links','Featured in the launch newsletter','Launch any week, skip the free queue']},
 growth:{name:'Growth',price:217,description:'Launch plus backlinks and traffic that last.',features:['Premium: badge, priority spot, launch story','Hand-submitted to 60+ directories','Ad on every page for one week']},
 takeover:{name:'Takeover',price:335,description:'Every placement, on one launch.',features:['Premium: badge, priority spot, launch story','Hand-submitted to 100+ directories','Feed banner and sidebar ad','Newsletter sponsorship']},
} as const;
export type LaunchOffer = keyof typeof LAUNCH_OFFERS | 'free';
export type LaunchAddons={center:boolean;sidebar:boolean;directories:'none'|'starter'|'pro'|'premium';newsletter:boolean};
export const EMPTY_ADDONS:LaunchAddons={center:false,sidebar:false,directories:'none',newsletter:false};
export function offerSelection(offer:LaunchOffer):{premium:boolean;addons:LaunchAddons}{
 return {premium:offer!=='free',addons:offer==='growth'?{...EMPTY_ADDONS,sidebar:true,directories:'pro'}:offer==='takeover'?{center:true,sidebar:true,directories:'premium',newsletter:true}:{...EMPTY_ADDONS}};
}
export function launchQuote(premium:boolean,addons:LaunchAddons){return (premium?39:0)+(addons.center?19:0)+(addons.sidebar?29:0)+({none:0,starter:99,pro:149,premium:199}[addons.directories])+(addons.newsletter?49:0);}
export function readLaunchOrder(form:FormData){
 const tier=String(form.get('launchTier')??'free');
 if(!['free','premium'].includes(tier))throw new Error('Choose Free or Premium.');
 let value:unknown;try{value=JSON.parse(String(form.get('launchAddons')??'{}'));}catch{throw new Error('Choose your launch extras again.');}
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Choose your launch extras again.');
 const input=value as Record<string,unknown>;
 for(const name of ['center','sidebar','newsletter'])if(input[name]!==undefined&&typeof input[name]!=='boolean')throw new Error('Choose valid launch extras.');
 const directories=String(input.directories??'none');
 if(!['none','starter','pro','premium'].includes(directories))throw new Error('Choose a valid directory plan.');
 const addons:LaunchAddons={center:input.center===true,sidebar:input.sidebar===true,newsletter:input.newsletter===true,directories:directories as LaunchAddons['directories']};
 return {tier,addons,total:launchQuote(tier==='premium',addons)};
}
