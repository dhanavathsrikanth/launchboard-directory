export const inputLabels:Record<string,[string,string]>={
 'slug-generator':['Page title','Path prefix (optional)'],'keyword-density':['Your text','Focus keyword (optional)'],'reading-time':['Your text','Words per minute (default 200)'],'keyword-difficulty':['Keyword',''],
 'ai-txt-generator':['Website URL','Organisation'],'mcp-json-generator':['MCP endpoint URL','Product name'],'llms-txt-generator':['Page URLs (one per line)','Site name'],
 'sitemap-split-merge':['URL list or sitemap XML','Second URL list or sitemap XML (optional)'],'sitemap-generator':['Page URLs (one per line)',''],'sitemap-index-generator':['Child sitemap URLs (one per line)',''],
 'robots-txt-tester':['Public website URL','Path to test (default /)'],'indexnow-tester':['Website URL','IndexNow key'],
 'privacy-policy-generator':['Product name','Operator name'],'terms-of-service-generator':['Product name','Operator name'],'cookie-policy-generator':['Product name','Operator name'],
 'email-signature-generator':['Your name','Role'],'page-speed-checker':['Public website URL','Device (mobile or desktop)'],
};
export const extraFields:Record<string,string[]>={
 'utm-builder':['medium','campaign','content','term'],'open-graph':['image','url'],'serp-preview':['url'],'meta-description':['url'],
 'press-kit-generator':['url','founder','contact'],'email-signature-generator':['url','brand','contact','phone','linkedin'],
 'backlink-value-calculator':['nofollow'],'robots-txt-tester':['agent'],'robots-txt-generator':['sitemap','delay'],
 'llms-txt-generator':['description'],'ai-txt-generator':['contact'],'mcp-json-generator':[],
 'sitemap-generator':['changefreq','priority','lastmod'],'sitemap-index-generator':['lastmod'],'sitemap-split-merge':['mode','chunkSize','baseUrl'],
 'privacy-policy-generator':['url','contact'],'terms-of-service-generator':['url','contact'],'cookie-policy-generator':['url','contact'],
};
export const fieldHelp:Record<string,string>={nofollow:'yes or no; default no',agent:'Crawler name, such as Googlebot; default *',sitemap:'Full sitemap URL; defaults to /sitemap.xml',delay:'Optional crawl delay in seconds',changefreq:'always, hourly, daily, weekly, monthly, yearly, or never',priority:'Optional number from 0 to 1',lastmod:'Optional date: YYYY-MM-DD',mode:'split or merge; default split',chunkSize:'URLs per file: 1–50,000; default 1,000',baseUrl:'Public directory for child files, such as https://example.com/',tools:'One tool per line: name | description',site:'Website URL for documentation'};
export const toolLimits:Record<string,string>={
 'mcp-json-generator':'Generates a client connection config. Server discovery and agent-skills files are not included.',
 'domain-rating':'Live Domain Rating needs an Ahrefs integration. This tool is currently unavailable; no score is estimated.',
 'bulk-domain-rating':'Bulk Domain Rating needs an Ahrefs integration. This tool is currently unavailable; no scores are estimated.',
 'indexnow-tester':'This checks the public key file only. Sending URLs to search engines is not enabled.',
 'page-speed-checker':'Uses Google PageSpeed Insights quota. A configured API key may be required. A run can take up to 60 seconds.',
 'startup-validation':'Produces an interview and experiment plan. It does not provide an AI validation score.',
 'privacy-policy-generator':'A working outline for review, not a finished legal policy.',
 'terms-of-service-generator':'A working outline for review, not finished legal terms.',
 'cookie-policy-generator':'A working outline for review, not a finished cookie policy.',
 'broken-link-checker':'Checks up to 10 public HTTPS links from one page. This is a sample, not a full-site crawl.',
};
