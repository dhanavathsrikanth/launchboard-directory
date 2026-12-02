'use client';
import { NativeSelect } from '@/components/ui/native-select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

import { useActionState, useRef, useState, type FormEvent } from 'react';
import { importListingWebsite } from '@/lib/actions/listing-import';
import { PRICING_LABEL, type PricingType } from '@/lib/site';
import { draftInput, productInput, normalizeProductWebsite } from '@/lib/product-input';
import type { ProductFormState } from '@/lib/actions/products';
import { Icon } from './Icons';
import { ProductMedia } from './ProductMedia';
import { ProductTags } from './ProductTags';
import { readScreenshotImages } from '@/lib/product-media';
import styles from './ProductForm.module.css';
import { FREE_LAUNCHES_PER_WEEK, type LaunchWeekOption } from '@/lib/launch-policy';
import { scoreProductReadiness } from '@/lib/readiness-score';

const PRICING_ORDER: PricingType[] = ['free', 'freemium', 'paid', 'open_source'];
const listFields = [['tags', 'Tags', 'AI, automation, productivity'], ['audience', 'Who is it for?', 'Founders, developers'], ['useCases', 'Use cases', 'Team collaboration, project planning'], ['platforms', 'Platforms', 'Web, API, iOS'], ['tech', 'Tech stack', 'Next.js, React, Postgres'], ['alternatives', 'Alternatives to', 'Notion, Trello']] as const;

export function ProductForm({ action, mode, categories = [], product, extra = {}, selectedCategoryIds = [], launchWeeks=[] }: {
  action: (state: ProductFormState, formData: FormData) => Promise<ProductFormState>;
  mode: 'create' | 'edit';
  launchWeeks?: LaunchWeekOption[];
  extra?: Record<string, unknown>;
  selectedCategoryIds?: string[];
  categories?: { id: string; name: string }[];
  product?: { id: string; status?: string; name: string; tagline: string; description: string | null; website: string; logoUrl: string | null; pricingType: PricingType };
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState({ name: product?.name ?? '', tagline: product?.tagline ?? '', description: product?.description ?? '', website: product?.website ?? '' });
  const [logo, setLogo] = useState(product?.logoUrl ?? '');
  const [brokenLogo, setBrokenLogo] = useState('');
  const [pricing, setPricing] = useState<PricingType>(product?.pricingType ?? 'free');
  const [selected, setSelected] = useState(selectedCategoryIds);
  const [query, setQuery] = useState('');
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [suggestedLogo, setSuggestedLogo] = useState('');
  const [lists, setLists] = useState<Record<string, string[]>>(() => Object.fromEntries(listFields.map(([key]) => [key, Array.isArray(extra[key]) ? (extra[key] as string[]).filter(value => typeof value === 'string') : []])));
  const [narrative, setNarrative] = useState({
    problem: String(extra.problem ?? ''),
    solution: String(extra.solution ?? ''),
    unique: String(extra.unique ?? ''),
    video: String(extra.video ?? ''),
    startingPrice: typeof extra.startingPrice === 'number' ? String(extra.startingPrice) : '',
    currency: String(extra.currency ?? 'USD'),
    screenshotsCount: Array.isArray(extra.screenshots) ? extra.screenshots.length : 0,
  });

  const liveReadiness = scoreProductReadiness({
    name: fields.name,
    tagline: fields.tagline,
    description: fields.description,
    logoUrl: logo,
    website: fields.website,
    pricingType: pricing,
    startingPrice: narrative.startingPrice.trim() && Number.isFinite(Number(narrative.startingPrice)) ? Number(narrative.startingPrice) : null,
    currency: narrative.currency.trim().toUpperCase(),
    categoriesCount: selected.length,
    platforms: lists.platforms ?? [],
    audience: lists.audience ?? [],
    useCases: lists.useCases ?? [],
    tags: lists.tags ?? [],
    tech: lists.tech ?? [],
    alternatives: lists.alternatives ?? [],
    problem: narrative.problem,
    solution: narrative.solution,
    unique: narrative.unique,
    screenshotsCount: narrative.screenshotsCount,
    hasVideo: /^https?:\/\//i.test(narrative.video.trim()),
    reviewsCount: 0,
    makerProfilePercent: 80,
    badgeValid: extra.badgeValid === true,
  });

  function jumpToField(anchor?: string) {
    if (!anchor || !formRef.current) return;
    const el =
      formRef.current.querySelector<HTMLElement>(`#${CSS.escape(anchor)}`) ??
      formRef.current.elements.namedItem(anchor);
    const target = el instanceof RadioNodeList ? el.item(0) : el;
    if (target instanceof HTMLElement) {
      const details = target.closest('details');
      if (details) details.open = true;
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      requestAnimationFrame(() => target.focus());
    }
  }
  const busy = pending || importing;

  function update(key: keyof typeof fields, value: string) {
    setFields(previous => ({ ...previous, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: '' }));
    setSubmitted(false);
    if (key === 'website') setImportMessage(null);
  }

  async function fillWebsite() {
    const website = normalizeProductWebsite(fields.website);
    setFields(previous => ({ ...previous, website }));
    if (!productInput.shape.website.safeParse(website).success) {
      setErrors(previous => ({ ...previous, website: 'Enter a full website URL, starting with https://.' }));
      formRef.current?.querySelector<HTMLInputElement>('#website')?.focus();
      return;
    }
    setImporting(true);
    setImportMessage(null);
    try {
      const result = await importListingWebsite(website);
      if (result.error) { setImportMessage({ text: result.error, error: true }); return; }
      setFields(previous => ({ ...previous,
        name: previous.name.trim() ? previous.name : result.name ?? '',
        tagline: previous.tagline.trim() ? previous.tagline : (result.tagline ?? '').slice(0,80),
        description: previous.description.trim() ? previous.description : result.description ?? '',
      }));
      if (result.logoUrl && !logo && result.logoUrl.startsWith('data:')) setSuggestedLogo(result.logoUrl);
      if (result.details) {
        const details = result.details;
        setLists(previous => ({ ...previous,
          tags: previous.tags.length ? previous.tags : details.tags,
          platforms: previous.platforms.length ? previous.platforms : details.platforms,
          audience: previous.audience.length ? previous.audience : details.audience,
          useCases: previous.useCases.length ? previous.useCases : details.useCases,
        }));
        setSelected(previous => previous.length ? previous : categories.filter(category => details.categoryNames.some(name => name.toLowerCase() === category.name.toLowerCase())).map(category => category.id));
      }
      setErrors({});
      setImportMessage({ text: 'Website details added to empty fields, including any available tags and platform information. Review them before submitting.' });
    } catch { setImportMessage({ text: 'Could not read this website. You can still enter your details below.', error: true }); }
    finally { setImporting(false); }
  }

  function validate(event: FormEvent<HTMLFormElement>) {
    if (busy || mediaBusy) { event.preventDefault(); return; }
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const draft = submitter?.value === 'draft';
    const data = new FormData(event.currentTarget);
    const parsed = (draft ? draftInput : productInput).safeParse({
      name: data.get('name') || (draft ? 'Untitled product' : ''),
      tagline: data.get('tagline'), description: data.get('description'),
      website: data.get('website'), logoUrl: data.get('logoUrl'),
      pricingType: data.get('pricingType'), categoryIds: data.getAll('categoryIds'),
    });
    const nextErrors: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) nextErrors[String(issue.path[0])] ??= issue.message;
    try { readScreenshotImages(data); } catch (error) { nextErrors.screenshotImages = (error as Error).message; }
    const video = String(data.get('video') ?? '').trim();
    if (video && !productInput.shape.website.safeParse(video).success) nextErrors.video = 'Enter a full http or https video URL.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      event.preventDefault();
      setSubmitted(false);
      const firstError = ['website', 'name', 'tagline', 'description', 'pricingType', 'categoryIds', 'logoUrl', 'screenshotImages', 'video'].find(key => nextErrors[key])!;
      if (firstError === 'categoryIds') setQuery('');
      const control = firstError === 'logoUrl' ? event.currentTarget.querySelector('#logo-upload') : firstError === 'screenshotImages' ? event.currentTarget.querySelector('#screenshot-upload') : event.currentTarget.elements.namedItem(firstError);
      const element = control instanceof RadioNodeList ? control.item(0) : control;
      if (element instanceof HTMLElement) {
        const details = element.closest('details');
        if (details) details.open = true;
        requestAnimationFrame(() => element.focus());
      }
    } else setSubmitted(true);
  }

  const error = (name: string) => errors[name] ? <p id={`${name}-error`} className={styles.fieldError}>{errors[name]}</p> : null;
  const accessibility = (name: string) => ({ 'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-error` : undefined });
  const visibleCategories = categories.filter(category => category.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <form ref={formRef} action={formAction} onSubmit={validate} onChange={event => {
      setSubmitted(false);
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        const name = target.name;
        if (name === 'problem' || name === 'solution' || name === 'unique' || name === 'video' || name === 'startingPrice' || name === 'currency') {
          setNarrative(previous => ({ ...previous, [name]: target.value }));
        } else if (name === 'screenshotImages') {
          try {
            const count = JSON.parse(target.value || '[]').length;
            setNarrative(previous => ({ ...previous, screenshotsCount: Number(count) || 0 }));
          } catch { /* ignore */ }
        }
        setErrors(previous => ({ ...previous, [name]: '' }));
      }
    }} noValidate className={styles.form}>
      {product && <input type="hidden" name="productId" value={product.id} />}
      <fieldset disabled={busy} className={styles.body}>
        {launchWeeks.length>0&&<section className={styles.section} aria-labelledby="launch-schedule"><div className={styles.sectionHeading}><Icon name="rocket" width={19} height={19}/><div><h2 id="launch-schedule">Choose your launch week</h2><p>{FREE_LAUNCHES_PER_WEEK} free launches per week across the directory.</p></div><span className={styles.badge}>Free launch</span></div><div className={styles.field}><label htmlFor="launchWeek">Preferred launch week</label><NativeSelect id="launchWeek" name="launchWeek" defaultValue={launchWeeks.some(w=>w.key===extra.launchWeek&&!w.full)?String(extra.launchWeek):launchWeeks.find(w=>!w.full)?.key}><option value="">Next available week</option>{launchWeeks.map(w=><option key={w.key} value={w.key} disabled={w.full}>{w.full?w.label.replace(/\d+ free slots$/,'Full'):w.label}</option>)}</NativeSelect><p className={styles.help}>Weeks run Monday–Sunday in UTC. Your slot is confirmed after approval. If your preferred week fills or passes during review, we use the next available week. Your product page stays in the directory after launch week.</p></div></section>}
        <section className={styles.section} aria-labelledby="product-basics">
          <div className={styles.sectionHeading}><Icon name="rocket" width={19} height={19} /><div><h2 id="product-basics">Product details</h2><p>Introduce your product to its next users.</p></div><span className={styles.badge}>Required</span></div>
          <div className={styles.field}>
            <label htmlFor="website">Product website <span>*</span></label>
            <div className={styles.importRow}><Input id="website" name="website" type="url" required maxLength={500} value={fields.website} onChange={event => update('website', event.target.value)} onBlur={event => update('website', normalizeProductWebsite(event.target.value))} placeholder="https://yourproduct.com" {...accessibility('website')} />{mode === 'create' && <Button variant="outline" type="button" className={styles.secondary} onClick={fillWebsite} disabled={busy || !fields.website.trim()}><Icon name="sparkles" width={15} height={15} />{importing ? 'Reading…' : 'Autofill'}</Button>}</div>
            {error('website')}<p className={styles.help}>{mode === 'create' ? 'Autofill adds website details to empty fields. You can also enter everything yourself.' : 'The official website visitors will open from your listing.'}</p>
            {importMessage && <p role="status" className={importMessage.error ? styles.fieldError : styles.importSuccess}>{importMessage.text}</p>}
          </div>
          <div className={styles.field}><label htmlFor="name">Product name <span>*</span></label><Input id="name" name="name" required minLength={2} maxLength={80} value={fields.name} onChange={event => update('name', event.target.value)} placeholder="e.g. Acme Analytics" {...accessibility('name')} />{error('name')}</div>
          <div className={styles.field}><div className={styles.labelRow}><label htmlFor="tagline">Tagline <span>*</span></label><span>{fields.tagline.length}/80</span></div><Input id="tagline" name="tagline" required minLength={10} maxLength={80} value={fields.tagline} onChange={event => update('tagline', event.target.value)} placeholder="e.g. Privacy-first analytics for indie SaaS" {...accessibility('tagline')} />{error('tagline')}<p className={styles.help}>Say what it does in one sentence. Up to 80 characters.</p></div>
          <div className={styles.field}><div className={styles.labelRow}><label htmlFor="description">Description <small>Optional · up to 2000 characters</small></label><span>{fields.description.length}/2000</span></div><Textarea id="description" name="description" rows={4} maxLength={2000} value={fields.description} onChange={event => update('description', event.target.value)} placeholder="What does your product do, who is it for, and what makes it useful?" {...accessibility('description')} />{error('description')}</div>
        </section>
        <section className={styles.section} aria-labelledby="product-discovery">
          <div className={styles.sectionHeading}><Icon name="grid" width={18} height={18} /><div><h2 id="product-discovery">Help people find it</h2><p>Choose the right home for your product.</p></div></div>
          <div className={styles.field}><label htmlFor="pricingType">Pricing <span>*</span></label><NativeSelect id="pricingType" name="pricingType" value={pricing} onChange={event => setPricing(event.target.value as PricingType)}>{PRICING_ORDER.map(value => <option key={value} value={value}>{PRICING_LABEL[value]}</option>)}</NativeSelect></div>
          <fieldset className={styles.categoryField} aria-invalid={!!errors.categoryIds} aria-describedby={errors.categoryIds ? 'categoryIds-error' : 'category-help'}><legend>Categories <span>*</span></legend><p id="category-help" className={styles.help}>Optional. Choose up to 3 categories that fit best.</p>
            {categories.length > 8 && <Input type="search" aria-label="Filter categories" placeholder="Find a category…" value={query} onChange={event => setQuery(event.target.value)} className={styles.categorySearch} />}
            <div className={styles.categories}>{categories.map(category => <label key={category.id} hidden={!visibleCategories.includes(category)} className={styles.category}><input type="checkbox" name="categoryIds" value={category.id} checked={selected.includes(category.id)} onChange={event => { setSelected(previous => event.target.checked ? [...previous, category.id] : previous.filter(id => id !== category.id)); setErrors(previous => ({ ...previous, categoryIds: '' })); setSubmitted(false); }} /><span>{category.name}</span></label>)}</div>
            {!visibleCategories.length && <p className={styles.help}>{categories.length ? 'No matching categories. Try another search.' : 'Categories are unavailable. You can save a draft and return later.'}</p>}{error('categoryIds')}
          </fieldset>
        </section>
        <section className={styles.section} aria-labelledby="product-media"><div className={styles.sectionHeading}><Icon name="grid" width={18} height={18} /><div><h2 id="product-media">Show your product</h2><p>Logo required; screenshots optional.</p></div><span className={styles.badge}>Logo required</span></div>
          <ProductMedia logo={logo} onLogoChange={value => { setLogo(value); setBrokenLogo(''); setErrors(previous => ({ ...previous, logoUrl: '' })); }} initialScreenshots={Array.isArray(extra.screenshots) ? extra.screenshots as string[] : []} disabled={busy} onBusyChange={setMediaBusy} suggestedLogo={suggestedLogo} />
          {error('logoUrl')}{error('screenshotImages')}
        </section>
        <details className={styles.details}><summary><span>More about your product<small>Audience, tags, platforms and features</small></span><span aria-hidden="true">+</span></summary><div className={styles.detailContent}>
          <p className={styles.help}>Optional details help the right people discover your product. Press Enter to add an item, or paste a list.</p>
          <div className={styles.grid}>{listFields.map(([key, label, placeholder]) => <ProductTags key={key} name={key} label={label} placeholder={placeholder} values={lists[key]} onChange={values => setLists(previous => ({ ...previous, [key]: values }))} />)}</div>
          {(['problem', 'solution', 'unique'] as const).map((key, index) => <div className={styles.field} key={key}><label htmlFor={key}>{['Problem you solve', 'Your solution', 'What makes it different'][index]}</label><Textarea id={key} name={key} rows={2} maxLength={2000} defaultValue={String(extra[key] ?? '')} /></div>)}
          <div className={styles.field}><label htmlFor="video">Video URL</label><Input id="video" name="video" type="url" maxLength={500} defaultValue={String(extra.video ?? '')} placeholder="https://…" {...accessibility('video')} />{error('video')}</div>
        </div></details>
        <details className={styles.details}><summary><span>Starting price<small>Optional product facts</small></span><span aria-hidden="true">+</span></summary><div className={styles.detailContent}><p className={styles.help}>Leave blank if the current price is unknown. Prices are shown publicly; keep them accurate.</p><div className={styles.field}><label htmlFor="startingPrice">Starting price</label><Input id="startingPrice" name="startingPrice" type="number" min="0" max="1000000" step="0.01" defaultValue={typeof extra.startingPrice==='number'?extra.startingPrice:''}/></div><div className={styles.field}><label htmlFor="currency">Currency</label><Input id="currency" name="currency" maxLength={3} defaultValue={String(extra.currency??'USD')}/></div></div></details>
        <details className={styles.details}><summary><span>Search & AI discovery<small>Already covered — customize only if you want to</small></span><span aria-hidden="true">+</span></summary><div className={styles.detailContent}><p className={styles.help}>We use your product name and description automatically. Add different text here only if needed.</p><div className={styles.field}><label htmlFor="seoTitle">SEO title <small>Optional</small></label><Input id="seoTitle" name="seoTitle" maxLength={80} defaultValue={String(extra.seoTitle ?? '')} placeholder={fields.name || 'Uses your product name'} /><p className={styles.help}>Up to 80 characters.</p></div><div className={styles.field}><label htmlFor="seoDescription">SEO description <small>Optional</small></label><Textarea id="seoDescription" name="seoDescription" maxLength={200} rows={3} defaultValue={String(extra.seoDescription ?? '')} placeholder={(fields.description || fields.tagline).slice(0, 200) || 'Uses your product description or tagline'} /><p className={styles.help}>Up to 200 characters.</p></div></div></details>
        <details className={styles.details}><summary><span>Outbound UTM attribution<small>Tag human clicks for GA4, Plausible &amp; PostHog</small></span><span aria-hidden="true">+</span></summary><div className={styles.detailContent}><input type="hidden" name="utmEnabledPresent" value="1"/><p className={styles.help}>Search engines always see your clean canonical website link. Human visitors receive clean UTM parameters on click so referral traffic appears in your analytics.</p><label className="flex items-center gap-2.5 text-xs font-medium text-gray-800"><input type="checkbox" name="utmEnabled" defaultChecked={extra.utmEnabled !== false}/>Enable Smart UTM attribution on human clicks</label><div className={styles.field}><label htmlFor="utmSource">utm_source <small>Optional</small></label><Input id="utmSource" name="utmSource" maxLength={80} defaultValue={String(extra.utmSource ?? 'launchboard')} placeholder="launchboard" /></div><div className={styles.field}><label htmlFor="utmCampaign">utm_campaign <small>Optional</small></label><Input id="utmCampaign" name="utmCampaign" maxLength={80} defaultValue={String(extra.utmCampaign ?? '')} placeholder="Defaults to your product slug or compare pair" /></div></div></details>
      </fieldset>
      <section className={styles.preview} aria-label="AI & launch readiness">
        <div className={styles.labelRow}>
          <h2>AI &amp; listing readiness</h2>
          <span className="font-mono text-xs font-semibold text-teal-700">{liveReadiness.listingScore}/85 on-platform pts</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${Math.round((liveReadiness.listingScore / 85) * 100)}%` }} />
        </div>
        {liveReadiness.topFixes.filter(f => f.pillar !== 'onsite_bridge').slice(0, 3).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {liveReadiness.topFixes.filter(f => f.pillar !== 'onsite_bridge').slice(0, 3).map(fix => (
              <button
                key={fix.id}
                type="button"
                onClick={() => jumpToField(fix.fieldAnchor)}
                className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] text-gray-700 hover:border-teal-300 hover:bg-teal-50/50"
              >
                +{fix.maxPoints - fix.points} pts: {fix.label}
              </button>
            ))}
          </div>
        )}
      </section>
      <section className={styles.preview} aria-label="Listing preview"><div className={styles.labelRow}><h2>Listing preview</h2><span>Updates as you type</span></div><div className={styles.previewCard}><div className={styles.logo}>{logo && brokenLogo !== logo ? <img src={logo} alt="" width={48} height={48} onError={() => setBrokenLogo(logo)} /> : <span>{fields.name.trim().slice(0, 1).toUpperCase() || 'P'}</span>}</div><div><h3>{fields.name || 'Your product name'}</h3><p>{fields.tagline || 'Your one-line product description appears here.'}</p><div className={styles.previewMeta}><span>{PRICING_LABEL[pricing]}</span>{categories.filter(category => selected.includes(category.id)).map(category => <span key={category.id}>{category.name}</span>)}</div></div></div></section>
      {Object.values(errors).some(Boolean) && <p role="alert" className={styles.alert}>Check the highlighted fields before saving.</p>}
      {submitted && state && 'error' in state && <p role="alert" className={styles.alert}>{state.error}</p>}
      <footer className={styles.footer}><p>Submissions are reviewed before going live.<br /><span>You can save a draft and finish later.</span></p><div>{(mode === 'create' || product?.status === 'draft') && <Button variant="outline" type="submit" name="intent" value="draft" formNoValidate className={styles.secondary} disabled={busy || mediaBusy}>{pending ? 'Saving…' : 'Save draft'}</Button>}<Button type="submit" name="intent" value="submit" className={styles.primary} disabled={busy || mediaBusy}>{pending ? 'Saving…' : mode === 'create' ? 'Submit for review' : 'Save and submit for review'}<Icon name="arrowRight" width={15} height={15} /></Button></div></footer>
    </form>
  );
}
