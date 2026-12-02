import type { ProductRow } from '@/lib/db/schema';
import { PRICING_LABEL } from '@/lib/site';
import { safeProductImage } from '@/lib/product-media';
import styles from './LaunchWorkflow.module.css';

export function SubmissionDetails({ product, extra, categories }: { product: ProductRow; extra: Record<string, unknown>; categories: string[] }) {
  const screenshots = Array.isArray(extra.screenshots) ? extra.screenshots.filter((value): value is string => typeof value === 'string' && safeProductImage(value)).slice(0, 6) : [];
  return <section className={styles.card} aria-label="Submitted listing">
    <div className={styles.productHeading}>{product.logoUrl ? <img src={product.logoUrl} alt={`${product.name} logo`} width={56} height={56} /> : <span className={styles.placeholder}>{product.name.slice(0, 1)}</span>}<div><h2>{product.name}</h2><p>{product.tagline || 'No tagline added.'}</p></div></div>
    <dl className={styles.facts}><div><dt>Website</dt><dd>{product.website ? <a href={product.website} target="_blank" rel="noopener noreferrer nofollow">{product.website} ↗</a> : 'Not added'}</dd></div><div><dt>Pricing</dt><dd>{PRICING_LABEL[product.pricingType]}</dd></div><div><dt>Categories</dt><dd>{categories.join(', ') || 'Not added'}</dd></div><div><dt>Maker</dt><dd>{product.makerName || 'Unknown maker'}</dd></div></dl>
    {typeof extra.launchWeek==='string'&&extra.launchWeek&&<><h3>Launch week</h3><p className={styles.copy}>{extra.launchWeek} · {product.status==='approved'?'Confirmed board placement':'Preferred week; confirmed after approval'}</p></>}
    <h3>Description</h3><p className={styles.copy}>{product.description || 'No description added.'}</p>
    {screenshots.length > 0 && <><h3>Product screenshots</h3><div className={styles.gallery}>{screenshots.map((src, index) => <img key={index} src={src} alt={`Submitted screenshot ${index + 1}`} />)}</div></>}
    {([['tags', 'Tags'], ['platforms', 'Platforms'], ['tech', 'Tech stack'], ['audience', 'Audience'], ['useCases', 'Use cases'], ['alternatives', 'Alternatives']] as const).map(([key, label]) => Array.isArray(extra[key]) && extra[key].length > 0 ? <div key={key}><h3>{label}</h3><p className={styles.copy}>{(extra[key] as unknown[]).filter(value => typeof value === 'string').join(', ')}</p></div> : null)}
    {([['problem', 'Problem'], ['solution', 'Solution'], ['unique', 'What makes it different'], ['video', 'Video'], ['seoTitle', 'Search title'], ['seoDescription', 'Search description']] as const).map(([key, label]) => typeof extra[key] === 'string' && extra[key] ? <div key={key}><h3>{label}</h3><p className={styles.copy}>{String(extra[key])}</p></div> : null)}
  </section>;
}

export function AdminAccessNotice() {
  return <section className={styles.card}><span className={styles.badge}>Restricted</span><h1>Admin access required</h1><p className={styles.copy}>You’re signed in as a maker. Reviewing and publishing submissions is available to approved administrators.</p><p className={styles.copy}>Ask the site owner to grant admin access to your account, then return to the moderation panel.</p><a href="/dashboard" className="button-secondary">Back to dashboard</a></section>;
}
