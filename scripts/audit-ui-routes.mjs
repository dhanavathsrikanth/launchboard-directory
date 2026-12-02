import fs from 'node:fs/promises';

// Read-only HTTP sweep of every public URL advertised by the application's sitemap.
const base = process.env.UI_AUDIT_BASE ?? 'http://localhost:3003';
const reportPath = process.env.UI_AUDIT_REPORT ?? 'docs/ui-route-audit.json';
const startedAt = new Date().toISOString();
const sitemap = await fetch(`${base}/sitemap.xml`, { signal: AbortSignal.timeout(90000) });
if (!sitemap.ok) throw new Error(`Sitemap HTTP ${sitemap.status}`);
const xml = await sitemap.text();
const paths = [...new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => {
  const url = new URL(match[1].replaceAll('&amp;', '&'));
  return url.pathname + url.search;
}))];
const workspace = ['/dashboard', '/dashboard/products', '/dashboard/analytics', '/dashboard/directory-submissions', '/dashboard/streaks', '/dashboard/profile', '/dashboard/settings', '/dashboard/notifications', '/dashboard/products/new'];
for (const path of workspace) if (!paths.includes(path)) paths.push(path);
let results = [];
try {
  const previous = JSON.parse(await fs.readFile(reportPath, 'utf8'));
  if (previous.base === base) results = previous.results.filter(entry => entry.status === 200 && !entry.errorOverlay && (entry.heading || entry.protected));
} catch {}
const totalPaths = paths.length;
const completed = new Set(results.map(entry => entry.path));
const pendingPaths = paths.filter(path => !completed.has(path));
let cursor = 0;
async function worker() {
  while (cursor < pendingPaths.length) {
    const path = pendingPaths[cursor++];
    const start = Date.now();
    let entry;
    try {
      const response = await fetch(base + path, { redirect: 'follow', signal: AbortSignal.timeout(90000) });
      const html = await response.text();
      const heading = html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1]?.replace(/<[^>]+>/g, '').trim() ?? null;
      // App Router can stream an auth redirect as a refresh tag after HTTP 200.
      const redirectedToSignIn = new URL(response.url).pathname.startsWith('/auth/') || /<meta\b[^>]*id="__next-page-redirect"[^>]*content="[^"\n]*url=\/auth\//.test(html);
      entry = { path, status: response.status, heading, protected: redirectedToSignIn, hasMain: /<main\b/.test(html), errorOverlay: /data-nextjs-error|id="__next_error__"/.test(html), milliseconds: Date.now() - start };
    } catch (error) { entry = { path, status: 0, error: error.message, milliseconds: Date.now() - start }; }
    results.push(entry);
    if (results.length % 5 === 0) {
      console.log(`Checked ${results.length}/${totalPaths} URLs`);
      await save();
    }
  }
}
async function save() {
  const failures = results.filter(entry => entry.status !== 200 || entry.errorOverlay || (!entry.heading && !entry.protected));
  await fs.writeFile(reportPath, JSON.stringify({ base, startedAt, updatedAt: new Date().toISOString(), total: totalPaths, checked: results.length, failures: failures.length, checks: 'HTTP status, rendered h1/main, error overlay. This is not a visual audit.', results: [...results].sort((a,b) => a.path.localeCompare(b.path)) }, null, 2));
}
console.log(`Auditing ${totalPaths} URLs; ${results.length} already passed, ${pendingPaths.length} remaining`);
await Promise.all(Array.from({length: 6}, () => worker()));
await save();
console.log(`Saved ${results.length} results to ${reportPath}`);
