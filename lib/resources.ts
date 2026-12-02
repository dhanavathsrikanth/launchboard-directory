import {editorial,type EditorialPost} from './editorial';
const basePosts=[
 {slug:'launch-checklist',title:'A practical checklist for your next product launch',description:'Get your listing, product page, and first conversations ready before launch week.',category:'Launch guide',minutes:4,sections:[['Start with the person using it','Write down who the product helps, what they are trying to do, and what gets in their way. Use the words they would use to describe the problem.'],['Make the first visit count','Check your landing page on a phone. Put the core benefit, a product screenshot, pricing, and a clear next step where people can find them. Test the sign-up journey yourself.'],['Prepare your listing','Choose a crisp logo, a specific tagline, and screenshots that show the product in use. Explain what is available today. Save a draft and ask a trusted user to read it.'],['Show up during launch week','Answer questions, thank people for useful feedback, and write down what you learn. Share your listing with people who have a reason to care.'],['Keep learning after launch','Watch visits and website clicks in your dashboard. Follow up on feedback, improve your product page, and keep the listing current.']]},
 {slug:'choosing-startup-directories',title:'How to choose directories for your startup',description:'A small, relevant submission list beats an unfocused batch of links.',category:'Distribution',minutes:3,sections:[['Start with relevance','Choose places where people already look for products like yours. Read a few recent listings before spending time on an application.'],['Check the submission requirements','Some sites accept software products; others require an integration, local business, or open-source project. Confirm eligibility and pricing on the directory itself.'],['Prepare a consistent kit','Keep your product name, URL, short description, categories, screenshots, and founder bio together. Tailor the description to each audience.'],['Measure useful visits','Track visits and sign-ups rather than counting links alone. A directory can be useful without a high authority score if the audience fits.']]},
 {slug:'writing-a-product-page',title:'Write a product page people can understand',description:'Explain the problem, show the product, and make the next step clear.',category:'Product pages',minutes:3,sections:[['Make the tagline specific','Describe a concrete job your product does. Avoid claims such as all-in-one or revolutionary unless you can explain what they mean.'],['Show a real workflow','Use screenshots to show the path from the user’s starting point to a useful outcome. Add captions that explain what changes.'],['Answer the obvious questions','State the platforms, pricing model, intended audience, and limitations. Link to the product website for the details that change often.']]},
 {slug:'ai-readable-product-listings',title:'Make your product listing useful to AI assistants',description:'Keep product facts clear, structured, and accessible.',category:'Discovery',minutes:3,sections:[['Publish facts that can be checked','Use a stable product URL and a description that explains what the product actually does. Keep pricing labels accurate.'],['Provide structured information','Categories, platforms, and maker details help people and software interpret a listing. A Markdown version gives agents a simpler representation.'],['Keep expectations grounded','Accessible pages help discovery. They do not guarantee a search position or a citation in an AI answer. Update the facts when your product changes.']]},
 {slug:'best-product-hunt-alternatives-2026',title:'Choosing a launch platform for an indie product',description:'Compare launch timing, audience, product pages, and how you will measure success.',category:'Launch guide',minutes:3,sections:[['Decide what a useful launch looks like','You might need feedback, your first customers, or a page that stays discoverable. Pick the goal before choosing the channel.'],['Compare the experience','Look at launch windows, moderation, category fit, community activity, and what remains after the board resets. Read each platform’s current rules.'],['Build a repeatable plan','Prepare your listing once, adapt it for each audience, and record where useful conversations and sign-ups come from.']]},
 {slug:'best-saas-directories-2026',title:'A directory submission plan for SaaS founders',description:'Find relevant places to list your product and keep track of what works.',category:'Distribution',minutes:3,sections:[['Choose a manageable shortlist','Start with launch communities, a relevant software review site, and the marketplaces your product supports.'],['Use accurate information','Keep product descriptions, screenshots, platform support, and pricing aligned with your live website.'],['Revisit the results','Review referral traffic, new users, and questions after a few weeks. Keep worthwhile listings up to date.']]},
]
export const posts:EditorialPost[]=basePosts.map(post=>({...post,...editorial[post.slug]}));

// Factual reference scores observed on the source directory on 21 Oct 2026.
// These are dated snapshots, never presented as live authority lookups.
export const directories=[
 ['Chrome Web Store','https://chromewebstore.google.com','Browser extensions','Free',100,false],
 ['Google Business Profile','https://www.google.com/business/','Business','Free',100,true],
 ['Trustpilot','https://www.trustpilot.com','Reviews','Freemium',94,false],
 ['Unsplash','https://unsplash.com','Creative community','Free',94,true],
 ['SourceForge','https://sourceforge.net','Open source','Free',93,true],
 ['Notion Marketplace','https://www.notion.com/templates','Templates','Freemium',92,false],
 ['Slack App Directory','https://slack.com/apps','Integrations','Free',92,false],
 ['Capterra','https://www.capterra.com','Software reviews','Freemium',91,true],
 ['Clutch','https://clutch.co','Business','Free',91,false],
 ['Crunchbase','https://www.crunchbase.com','Startups','Freemium',91,false],
 ['DEV Community','https://dev.to','Community','Free',91,true],
 ['G2','https://www.g2.com','Software reviews','Freemium',91,true],
 ['Hacker News','https://news.ycombinator.com','Community','Free',91,false],
 ['Product Hunt','https://www.producthunt.com','Product launches','Free',91,false],
 ['Zapier App Directory','https://zapier.com/apps','Integrations','Free',91,false],
 ['Make App Directory','https://www.make.com/en/integrations','Integrations','Free',90,false],
 ['n8n Integrations','https://n8n.io/integrations/','Integrations','Free',90,true],
].map(([name,url,category,pricing,dr,dofollow])=>({name:String(name),url:String(url),category:String(category),pricing:String(pricing),dr:Number(dr),dofollow:Boolean(dofollow),slug:String(name).toLowerCase().replace(/[^a-z0-9]+/g,'-')}));

export const faq=[
 ['What is Launchboard?','A weekly product launch board for indie makers. Submit a product, collect community feedback, and keep a public product page after launch week.'],
 ['How do I launch a product?','Sign in, open New launch, add your product details and choose a preferred launch week. Save a draft or submit for moderation. Approval confirms your board placement; full or elapsed weeks move to the next available week.'],
 ['How many free products can launch each week?','The directory has 25 free launch slots per ISO week across all makers. Weeks run Monday–Sunday in UTC. Slots are confirmed at approval, not when saving a draft or submitting for review. Verified Premium listings do not consume free slots.'],
 ['When does a scheduled launch open?','Your product page becomes public after approval. Voting, comments and reviews open when its launch week starts on Monday at 00:00 UTC. Your listing remains available after launch week.'],
 ['Is a launch free?','Yes. A standard launch includes a product page, community voting, reviews, and a maker dashboard. Optional placement requests are reviewed separately.'],
 ['Is a website badge required?','New free launches require a badge or followed link to their product page on the listed website before approval. Their product-page backlink remains followed while the badge check is valid and is rechecked weekly on access. Verified Premium skips this requirement. Existing listings keep their previous terms.'],
 ['How are products ranked?','The weekly board uses community upvotes. Promoted launches may appear above standard listings and carry a visible badge.'],
 ['Can I edit my product?','Yes. Open Products in your workspace and choose Edit. Updated submissions return to moderation before appearing publicly.'],
 ['What happens after launch week?','Your product page remains available, and the weekly board stays accessible in the archive.'],
 ['Do you guarantee search rankings?','No. Product pages include structured data and readable content, but search engines and AI services decide what they index and cite.'],
 ['Can developers access the catalog?','Yes. Read the public API contract, JSON product feed, RSS feeds, and Markdown product pages without an API key.'],
] as const;
