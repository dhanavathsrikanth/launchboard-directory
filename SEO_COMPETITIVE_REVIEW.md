# Search visibility review — 22 October 2026

## What was observed in Chrome

Google was checked from the current India session. For the three non-brand searches, Google's “Try without personalisation” option was used and the footer confirmed results were not personalised. Location, time, experiments and other factors still affect results. These are observations, not a global rank-tracking report.

| Query | Observed ScrollLaunch visibility |
|---|---|
| scrolllaunch | First organic result, sitelinks and an AI Overview in the initial personalised brand search. |
| product hunt alternatives | First organic result after disabling personalisation. The ranking URL was the alternatives article, not the homepage. |
| startup directories | First results page, plus a source in the visible AI Overview. |
| free ahrefs dr checker | Source in the visible AI Overview; not a regular top organic result in the observed first-page listing. Ahrefs itself led the results. |

Search screenshot: `../scrolllaunch-google-ranking.png`.

## What ScrollLaunch does well

Its [ranking alternatives article](https://www.scrolllaunch.com/blog/best-product-hunt-alternatives-2026) addresses the decision directly with a comparison matrix, stage-specific advice, trade-offs, FAQs and related resources. It links the guide to directory, tool and product pages. Its document title, description and canonical are specific to the article; visible structured data includes BlogPosting and BreadcrumbList.

The inspected [GrayGrids competitor](https://graygrids.com/blog/product-hunt-alternatives) spends more of its opening explaining launches generally, and its body still contains a 2025 heading despite a 2026 headline. That makes ScrollLaunch's article more directly useful for the current query in this comparison; it does not establish that ScrollLaunch is better than every competitor.

The brand search also surfaced Product Hunt, LinkedIn and Trustpilot pages. These show an external web presence. Their backlink strength, referral traffic and causal effect on rankings were not measured.

## Confirmed differences in our app

Our corresponding article is a brief three-section guide. The live browser showed:

- Title: `The maker journal — Launchboard`, rather than the article topic.
- Description: the generic site description.
- Canonical: `http://localhost:3000/blog/best-product-hunt-alternatives-2026` in the local environment.
- Structured data: Organization and WebSite only.
- `/robots.txt` and `/sitemap.xml`: HTTP 404 in the local build.

Relevant implementation: `app/[...path]/page.tsx`, `components/ResourcePage.tsx`, `lib/resources.ts`, `app/layout.tsx` and `lib/site.ts`.

The app currently being reviewed is a localhost build. It cannot compete in public Google results at that address. Deployment and ownership of a production domain were not verified in this review.

Our directory contains 17 dated reference entries. ScrollLaunch's public directory advertises more than 1,000 entries; those individual rows were not revalidated here. Several of our tools also have narrower scopes or missing integrations, as recorded in `TOOL_AUDIT.md`.

## Recommended order of work

1. Confirm the intended public domain, deploy, and use that host consistently in production canonical URLs. Verify the site in Search Console.
2. Give every article, tool and catalog detail page its own descriptive title and description; avoid inherited generic metadata.
3. Add an XML sitemap for real public URLs. Add robots.txt with the correct sitemap location and appropriate treatment of private areas. Their absence alone does not prove a ranking penalty.
4. Publish original, evidence-backed comparisons and genuinely useful directory data. Do not copy the ranking article or inflate page counts with thin variations.
5. Link relevant guides, tools, categories and listings together using descriptive links. Add appropriate article and breadcrumb structured data that matches visible content.
6. Complete high-value tool integrations and include useful instructions, examples and explanations on tool pages.
7. Build an authentic launch and distribution presence; measure indexed URLs, impressions, clicks and queries in Search Console before drawing ranking conclusions.

Google's [content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) emphasizes useful, original content. Its [link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) explains that crawlable links help discovery and understanding. Its [AI search guidance](https://developers.google.com/search/docs/appearance/ai-features) says AI features do not require special optimizations beyond SEO fundamentals. Markdown twins, llms.txt, schema and an improved UI are not guarantees of rankings or AI citations.

These are plausible contributing strengths and confirmed implementation gaps. The exact ranking causes cannot be established without search-performance data, backlink analysis and broader measurements.
