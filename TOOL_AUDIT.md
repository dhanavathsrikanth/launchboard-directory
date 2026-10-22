# Tool audit — 22 October 2026

## What was verified

All 73 ScrollLaunch tool pages were opened in the browser and their visible controls/capabilities recorded in `tool-audit/reference.json`. All 73 local tool pages were exercised with the fixtures in `tool-audit/fixtures.json`; outputs and errors are in `tool-audit/results.json`.

**70 sample runs produced results; 2 Ahrefs tools are explicitly unavailable; PageSpeed returned a Google quota error.** A successful sample run is a working baseline, not proof of every edge case or full feature parity. Source-page review covered visible capability descriptions; this was not an execution test of every original tool.

35 focused regression tests pass, covering local conversions, sitemap generation/splitting, robots rules, llms file checks, SEO extraction and network policy. Production compilation and TypeScript passed.

## UI changes

- Replaced default JSON-only output with readable metric cards, tables, grouped lists and downloadable file sections. Raw data is available in a disclosure.
- Added example inputs, clear/reset controls, field hints and honest service/feature limitations.
- Added visual metadata previews and copy/download controls.
- Favicon, QR and OG-image tools render live previews and export locally. Asset controls and preview share a wider-screen layout and stack on mobile. A downloaded favicon PNG was inspected and confirmed to be 32 x 32 pixels.
- The dedicated SEO report includes a score, fixes, filtered checklist and search preview.

## Remaining parity gaps

The tools are not all equivalent to or better than the source in every function. The most material gaps are live Ahrefs scores, Google PageSpeed quota, AI startup scoring, tailored legal policy drafts, advanced MCP/skills files, some preview controls and higher crawl limits. The rows below record narrower scopes rather than treating them as completed parity.

## Per-tool results

| Tool | Browser sample | Scope / remaining difference |
|---|---|---|
| ai-txt-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| backlink-value-calculator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| broken-link-checker | Result produced | Sample of first 10 HTTPS links; source probes up to 30 HTTP(S) links. |
| bulk-domain-rating | Unavailable | Unavailable: Ahrefs integration required. |
| canonical-url-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| cookie-policy-generator | Result produced | Working outline, not a personalised complete policy. |
| csv-to-markdown | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| dns-lookup | Result produced | A, AAAA, MX, NS, TXT, CNAME and SOA. |
| dofollow-nofollow-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| domain-rating | Unavailable | Unavailable: Ahrefs integration required. |
| email-auth-checker | Result produced | MX/TXT/DMARC and supplied/default DKIM selector; no automatic scan of common selectors. |
| email-signature-generator | Result produced | HTML and plain-text output; website, email, phone and profile fields included. |
| faq-schema-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| favicon-generator | Result produced | Live preview, palette, custom hex, corners; 16/32/180/512 PNG exports. |
| geo-checker | Result produced | File presence and JSON-LD checks; fewer markdown-twin and readiness breakdowns than source. |
| heading-analyzer | Result produced | Heading outline plus missing/multiple H1 and skipped-level warnings. |
| hreflang-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| html-to-markdown | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| http-header-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| image-alt-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| indexnow-tester | Result produced | Key-file verification only; no submissions sent. |
| iso-week | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| json-to-markdown | Result produced | Nested lists; no array-to-table mode. |
| keyword-density | Result produced | Single-word and two-word counts, focus phrase hits/density; denominator is all words, explicitly described. |
| keyword-difficulty | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| keyword-generator | Result produced | Categorised local ideas; fewer variants than source. |
| launch-checklist | Result produced | 12 items with local persistence; source has a longer phase-based checklist. |
| llms-txt-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| llms-txt-validator | Result produced | Status, HTML detection, Markdown shape and size checks. |
| mcp-json-generator | Result produced | Client config only; source additionally generates discovery and agent-skills files. |
| meta-description | Result produced | Visual preview; character range only, no rendered pixel estimate. |
| meta-tags-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| og-image-generator | Result produced | Live 1200x630 preview with headline, brand and accent. |
| open-graph | Result produced | Text link preview and generated tags; not a full platform image-preview emulator. |
| page-speed-checker | External quota error | Blocked by Google quota in this environment; API key/quota required. |
| paste-to-markdown | Result produced | Whitespace and common bullet cleanup; not a rich-text clipboard converter. |
| press-kit-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| privacy-policy-generator | Result produced | Working outline, not a personalised complete policy. |
| qr-code-generator | Result produced | Local generation; 200/280/400/512/1024px sizes. |
| readability-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| reading-time | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| redirect-checker | Result produced | HTTP redirect chain over HTTPS. Meta refresh / HTTP upgrade chains not supported. |
| redirect-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| robots-txt-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| robots-txt-tester | Result produced | Bot/path rules, longest match, wildcards; unavailable files not treated as verified Allow. |
| schema-markup-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| seo-checker | Result produced | 11 checks, equal-weight score, fixes and preview. No Ahrefs DR; source uses a different score. |
| serp-preview | Result produced | Visual preview; no live-tag import, pixel estimate or desktop/mobile snippet toggle. |
| show-hn-title-scorer | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| sitemap-analytics | Result produced | Basic hosts/path-prefix/depth analysis. Does not include the source extension/depth distributions. |
| sitemap-checker | Result produced | Up to 8 fetched files / 2,000 page entries. Gzip and index expansion supported; sampling limits explicit. |
| sitemap-compare | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| sitemap-frequency-analyzer | Result produced | Changefreq counts and priority list; fewer optimisation hints than source. |
| sitemap-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| sitemap-index-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| sitemap-link-counter | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| sitemap-split-merge | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| sitemap-url-extractor | Result produced | Pasted XML/list or public sitemap URL; remote input uses the same 8-file/2,000-entry cap. |
| sitemap-validator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| slug-generator | Result produced | Includes optional path prefix. |
| ssl-checker | Result produced | Verified TLS with fresh session for certificate metadata; invalid TLS is rejected. |
| startup-name-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| startup-validation | Result produced | Interview/experiment plan only; source has a scored validation brief. |
| tagline-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| terms-of-service-generator | Result produced | Working outline, not personalised complete legal terms. |
| title-tag-generator | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| utm-builder | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| webpage-to-markdown | Result produced | Fetch + browser DOM conversion preserving common headings, lists and links. |
| website-compare | Result produced | On-page matrix and checklist. No Ahrefs DR. |
| website-down-checker | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| whois-lookup | Result produced | RDAP events and nameservers; registration age and registrar are not summarised. |
| word-counter | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |
| xml-to-markdown | Result produced | Basic function verified with the recorded sample; shared readable output and copy/download UI. |

## Final visual verification

Desktop asset layout checked at 1440 x 900, mobile layout at 390 x 844. The favicon mobile page had document width 375px within a 390px viewport, with no horizontal overflow. Representative structured-result and file-output pages were also checked on mobile. Visual proof is saved as ../tools-favicon-desktop.png and ../tools-favicon-mobile.png.
