'use client';
import { useActionState, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Check, ChevronDown, ExternalLink, ImagePlus, LoaderCircle, Save, ShieldCheck, Sparkles, Star, WandSparkles, X } from 'lucide-react';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { NativeSelect } from './ui/native-select';
import { ProductMedia } from './ProductMedia';
import { ProductTags } from './ProductTags';
import { importListingWebsite } from '@/lib/actions/listing-import';
import { submitProduct } from '@/lib/actions/products';
import { draftInput, normalizeProductWebsite, productInput } from '@/lib/product-input';
import { readScreenshotImages } from '@/lib/product-media';
import { LAUNCH_OFFERS, EMPTY_ADDONS, launchQuote, offerSelection, type LaunchAddons, type LaunchOffer } from '@/lib/launch-offers';
import type { LaunchWeekOption } from '@/lib/launch-policy';
import { scoreProductReadiness } from '@/lib/readiness-score';
import { PRICING_LABEL, PRICING_STYLE, type PricingType } from '@/lib/site';
import styles from './ScrollLaunchForm.module.css';

const audiences = ['Startups', 'Founders', 'Agencies', 'Freelancers', 'Developers', 'Marketers', 'Designers', 'Ecommerce Brands', 'Content Creators', 'Students', 'Small Businesses', 'Enterprises'];
const socials = [['twitter', 'X (Twitter)'], ['github', 'GitHub'], ['productHunt', 'Product Hunt'], ['discord', 'Discord'], ['linkedin', 'LinkedIn'], ['appStore', 'App Store'], ['playStore', 'Play Store'], ['chromeExtension', 'Chrome Extension']];

export function ScrollLaunchForm({ categories, weeks }: { categories: { id: string; name: string }[]; weeks: LaunchWeekOption[] }) {
  const [state, action, pending] = useActionState(submitProduct, null);
  const ref = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState({ website: '', name: '', tagline: '', description: '' });
  const [pricing, setPricing] = useState<PricingType>('free');
  const [prefill, setPrefill] = useState('');
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [logo, setLogo] = useState('');
  const [suggested, setSuggested] = useState('');
  const [mediaBusy, setMediaBusy] = useState(false);
  const [premium, setPremium] = useState(true);
  const [addons, setAddons] = useState<LaunchAddons>({ ...EMPTY_ADDONS });
  const [selectedOffer, setOffer] = useState<LaunchOffer>('premium');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedCategories, setCategories] = useState<string[]>([]);
  const [categoryQuery, setCategoryQuery] = useState('');
  const [lists, setLists] = useState<Record<string, string[]>>({ tags: [], tech: [], platforms: [], audience: [], alternatives: [] });
  const [narrative, setNarrative] = useState({
    problem: '',
    solution: '',
    unique: '',
    useCases: '',
    video: '',
    startingPrice: '',
    currency: 'USD',
    screenshotsCount: 0,
  });

  const total = launchQuote(premium, addons);
  const busy = pending || importing || mediaBusy;
  const paid = total > 0;

  const liveReadiness = scoreProductReadiness({
    name: fields.name,
    tagline: fields.tagline,
    description: fields.description,
    logoUrl: logo,
    website: fields.website,
    pricingType: pricing,
    startingPrice: narrative.startingPrice.trim() && Number.isFinite(Number(narrative.startingPrice)) ? Number(narrative.startingPrice) : null,
    currency: narrative.currency.trim().toUpperCase(),
    categoriesCount: selectedCategories.length,
    platforms: lists.platforms ?? [],
    audience: lists.audience ?? [],
    useCases: narrative.useCases.split(/[,\n]/).map(v => v.trim()).filter(Boolean),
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
    badgeValid: premium,
  });

  const descWords = fields.description.trim() ? fields.description.trim().split(/\s+/).length : 0;

  function update(key: keyof typeof fields, value: string) {
    setFields(v => ({ ...v, [key]: value }));
    setErrors(v => ({ ...v, [key]: '' }));
  }

  function applyDescriptionTemplate() {
    const template = [
      `${fields.name || 'This product'} ${fields.tagline ? `helps users ${fields.tagline.charAt(0).toLowerCase() + fields.tagline.slice(1)}` : 'solves ...'}.`,
      '',
      'Who it is for: ',
      'Key workflow / why we built it: ',
    ].join('\n');
    const next = fields.description.trim()
      ? `${fields.description.trim()}\n\nWho it is for: \nWhy we built it: `
      : template;
    update('description', next.slice(0, 2000));
  }

  function cleanDescriptionSpacing() {
    const cleaned = fields.description
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    update('description', cleaned);
  }

  function jumpToField(anchor?: string) {
    if (!anchor || !ref.current) return;
    const mappedAnchor = anchor === 'screenshots' ? 'screenshot-upload' : anchor;
    const el =
      ref.current.querySelector<HTMLElement>(`#${CSS.escape(mappedAnchor)}`) ??
      ref.current.elements.namedItem(mappedAnchor);
    const target = el instanceof RadioNodeList ? el.item(0) : el;
    if (target instanceof HTMLElement) {
      const details = target.closest('details');
      if (details) details.open = true;
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      requestAnimationFrame(() => target.focus());
    }
  }

  function choose(offer: LaunchOffer) {
    const next = offerSelection(offer);
    setOffer(offer);
    setPremium(next.premium);
    setAddons(next.addons);
  }

  function addon<K extends keyof LaunchAddons>(key: K, value: LaunchAddons[K]) {
    setOffer('free');
    setAddons(v => ({ ...v, [key]: value }));
  }

  async function fill() {
    const website = normalizeProductWebsite(prefill || fields.website);
    if (!productInput.shape.website.safeParse(website).success) {
      setFeedback('Enter a full website URL, starting with https://.');
      return;
    }
    setImporting(true);
    setFeedback('');
    try {
      const result = await importListingWebsite(website);
      if (result.error) {
        setFeedback(result.error);
        return;
      }
      setFields(v => ({
        website,
        name: v.name || result.name || '',
        tagline: v.tagline || (result.tagline || '').slice(0, 80),
        description: v.description || result.description || '',
      }));
      if (result.logoUrl) setSuggested(result.logoUrl);
      if (result.details) {
        const details = result.details;
        setLists(v => ({
          ...v,
          tags: v.tags.length ? v.tags : details.tags.slice(0, 3),
          platforms: v.platforms.length ? v.platforms : details.platforms,
          audience: v.audience.length ? v.audience : details.audience.slice(0, 3),
        }));
        setCategories(
          categories
            .filter(c => details.categoryNames.some(name => name.toLowerCase() === c.name.toLowerCase()))
            .slice(0, 3)
            .map(c => c.id),
        );
      }
      setFeedback('Website details added. Review your listing and confirm the logo.');
    } catch {
      setFeedback('Could not read this website. Enter your details below.');
    } finally {
      setImporting(false);
    }
  }

  function validate(event: FormEvent<HTMLFormElement>) {
    const draft = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value === 'draft';
    if (busy || (!draft && paid)) {
      event.preventDefault();
      return;
    }
    const data = new FormData(event.currentTarget);
    const result = (draft ? draftInput : productInput).safeParse({
      name: data.get('name') || (draft ? 'Untitled product' : ''),
      website: data.get('website'),
      tagline: data.get('tagline'),
      description: data.get('description'),
      logoUrl: data.get('logoUrl'),
      pricingType: data.get('pricingType'),
      categoryIds: data.getAll('categoryIds'),
    });
    const next: Record<string, string> = {};
    if (!result.success) for (const issue of result.error.issues) next[String(issue.path[0])] ??= issue.message;
    try {
      readScreenshotImages(data);
    } catch (error) {
      next.screenshots = (error as Error).message;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      event.preventDefault();
      const key = Object.keys(next)[0];
      const element =
        key === 'logoUrl'
          ? event.currentTarget.querySelector<HTMLElement>('#logo-upload')
          : event.currentTarget.querySelector<HTMLElement>(`[name="${key}"]`);
      element?.closest('details')?.setAttribute('open', '');
      element?.focus();
    }
  }

  const err = (key: string) => (errors[key] ? <p className={styles.error} role="alert">{errors[key]}</p> : null);
  const field = (key: keyof typeof fields, label: string, placeholder: string, required = false) => (
    <div className={styles.field}>
      <label htmlFor={key}>
        {label}
        {required && <b> *</b>}
      </label>
      <Input
        id={key}
        name={key}
        value={fields[key]}
        placeholder={placeholder}
        maxLength={key === 'tagline' ? 80 : key === 'name' ? 80 : 500}
        onChange={e => update(key, e.target.value)}
        aria-invalid={!!errors[key]}
      />
      {err(key)}
    </div>
  );
  const sectionTitle = (title: string, description: string) => (
    <div className={styles.sectionTitle}>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
  const payText = `Pay $${total}`;
  const selectedCategoryNames = categories.filter(c => selectedCategories.includes(c.id)).map(c => c.name);
  const missingChecks = liveReadiness.topFixes.filter(f => f.pillar !== 'onsite_bridge').slice(0, 4);

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <h1>Launch a product</h1>
        <p>Paste your URL, review your live readiness score and preview, and launch free or boosted.</p>
      </header>
      <form
        ref={ref}
        action={action}
        noValidate
        onSubmit={validate}
        onChange={event => {
          const target = event.target;
          if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
            const name = target.name;
            if (name === 'problem' || name === 'solution' || name === 'unique' || name === 'useCases' || name === 'video' || name === 'startingPrice' || name === 'currency') {
              setNarrative(prev => ({ ...prev, [name]: target.value }));
            } else if (name === 'screenshotImages') {
              try {
                const count = JSON.parse(target.value || '[]').length;
                setNarrative(prev => ({ ...prev, screenshotsCount: Number(count) || 0 }));
              } catch {
                // ignore malformed count
              }
            }
          }
        }}
        className={styles.form}
      >
        <input type="hidden" name="launchTier" value={premium ? 'premium' : 'free'} />
        <input type="hidden" name="launchAddons" value={JSON.stringify(addons)} />

        <section className={styles.prefill}>
          <h2>Start with your URL</h2>
          <p>Paste your site to fill name, tagline, description, and metadata automatically. Then refine what matters.</p>
          <label htmlFor="prefill-url">Website URL</label>
          <div>
            <Input
              id="prefill-url"
              value={prefill}
              onChange={e => setPrefill(e.target.value)}
              placeholder="https://www.example.com/"
            />
            <Button type="button" onClick={fill} disabled={busy}>
              {importing ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
              {importing ? 'Reading website…' : 'Autofill URL'}
            </Button>
          </div>
          {feedback && <p role="status">{feedback}</p>}
        </section>

        <section className={styles.section}>
          {sectionTitle('The essentials', 'Only these are needed to launch.')}
          <div className={styles.fields}>
            {field('name', 'Product Name', 'e.g. Launchboard', true)}
            {field('tagline', 'Tagline', 'A short, catchy description (max 80 chars)', true)}
            <small className={styles.counter}>{fields.tagline.length}/80</small>
            <div className={styles.field}>
              <div className={styles.descriptionLabel}>
                <label htmlFor="description">Description</label>
                <button type="button" onClick={applyDescriptionTemplate} title="Insert a structured launch description template">
                  <WandSparkles size={11} /> Structure draft
                </button>
                <button type="button" onClick={cleanDescriptionSpacing} disabled={!fields.description.trim()} title="Normalize line breaks and trailing spaces">
                  Clean spacing
                </button>
              </div>
              <Textarea
                id="description"
                name="description"
                value={fields.description}
                onChange={e => update('description', e.target.value)}
                placeholder="What does it do? Who is it for? Why did you build it?"
                rows={4}
                maxLength={2000}
              />
              <small className={styles.counter}>
                {descWords} {descWords === 1 ? 'word' : 'words'} · {fields.description.length}/2000
              </small>
              {err('description')}
            </div>
            {field('website', 'Website URL', 'https://yourproduct.com', true)}
          </div>
        </section>

        <section className={styles.section}>
          {sectionTitle('Media', 'Logo required · screenshots optional — drop, paste, or click.')}
          <div className={styles.media}>
            <ProductMedia
              logo={logo}
              onLogoChange={value => {
                setLogo(value);
                setErrors(v => ({ ...v, logoUrl: '' }));
              }}
              suggestedLogo={suggested}
              initialScreenshots={[]}
              disabled={busy}
              onBusyChange={setMediaBusy}
              onScreenshotsChange={count => setNarrative(prev => (prev.screenshotsCount === count ? prev : { ...prev, screenshotsCount: count }))}
              required
              compact
            />
            {err('logoUrl')}
            {err('screenshots')}
            <div className={styles.field}>
              <label htmlFor="video">Video URL</label>
              <Input id="video" name="video" type="url" placeholder="https://youtube.com/watch?v=... or Loom link" />
              <small>A YouTube, Loom, or Vimeo link showcasing your product.</small>
            </div>
          </div>
        </section>

        <section className={styles.boost}>
          {sectionTitle('Boost this launch', 'Pick a bundle, pay once, done.')}
          <div className={styles.bundles}>
            {(Object.keys(LAUNCH_OFFERS) as (keyof typeof LAUNCH_OFFERS)[]).map(key => {
              const offer = LAUNCH_OFFERS[key];
              return (
                <article key={key} className={selectedOffer === key ? styles.selectedBundle : ''}>
                  <button
                    type="button"
                    className={styles.bundleTitle}
                    onClick={() => choose(key)}
                    aria-label={`Select ${offer.name}`}
                    aria-pressed={selectedOffer === key}
                  >
                    <h3>{offer.name}</h3>
                    {selectedOffer === key ? <span>Selected</span> : key === 'growth' ? <span>Recommended</span> : null}
                  </button>
                  <p>{offer.description}</p>
                  <div className={styles.price}>
                    ${offer.price}
                    <small>one-time</small>
                  </div>
                  <ul>
                    {offer.features.map(f => (
                      <li key={f}>
                        <Check size={13} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button type="button" onClick={() => choose(key)} variant={selectedOffer === key ? 'default' : 'outline'}>
                    {selectedOffer === key ? 'Selected' : 'Choose bundle'} · ${offer.price}
                    <ArrowRight size={14} />
                  </Button>
                </article>
              );
            })}
          </div>
          <p className={styles.freeChoice}>
            Or build your own below.{' '}
            {premium && (
              <button type="button" onClick={() => choose('free')}>
                Launch free instead
              </button>
            )}
          </p>
          <button
            className={styles.premiumChoice}
            type="button"
            aria-pressed={premium}
            onClick={() => {
              setPremium(v => !v);
              setOffer('free');
            }}
          >
            <div>
              <h3>
                <Star size={16} />
                Premium · $39 once
              </h3>
              <p>Skip the weekly queue, get the gold badge, and a launch story with 4+ dofollow links. One-time.</p>
            </div>
            <span>{premium ? 'Selected' : 'Off'}</span>
          </button>
          <div className={styles.comparison}>
            <table>
              <thead>
                <tr>
                  <th>What you get</th>
                  <th>Free</th>
                  <th>Premium</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Launch week', 'Shared queue, 25 free spots/week', 'Any week, no cap'],
                  ['Feed position', 'Standard', 'Priority, above standard listings'],
                  ['Verified gold badge', 'Not included', 'Included'],
                  ['Product page backlink', 'Dofollow with your website badge', 'Always dofollow'],
                  ['Monday newsletter recap', 'Not included', 'Featured in the launch recap'],
                  ['Launch story on /blog', 'Not included', '4+ dofollow backlinks'],
                  ['Website badge step to publish', 'Required', 'Skipped'],
                ].map(row => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => (
                      <td key={i}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <details className={styles.addon}>
            <summary>
              <div>
                <h3>Homepage ads</h3>
                <p>Put your product in front of makers. From $19/week.</p>
              </div>
              <ChevronDown />
            </summary>
            <div className={styles.addonContent}>
              {([['center', 'Product Center Ad', 19], ['sidebar', 'Right Sidebar Ad', 29]] as const).map(([key, title, price]) => (
                <label className={styles.option} key={key}>
                  <input type="checkbox" checked={addons[key]} onChange={e => addon(key, e.target.checked)} />
                  <span>
                    <strong>{title}</strong>
                    <small>One ISO week</small>
                  </span>
                  <b>${price}</b>
                </label>
              ))}
            </div>
          </details>
          <details className={styles.addon}>
            <summary>
              <div>
                <h3>Directory submission</h3>
                <p>We submit you by hand to up to 100+ directories. Skip the busywork.</p>
              </div>
              <ChevronDown />
            </summary>
            <div className={styles.addonContent}>
              <label htmlFor="directory-plan">Directory plan</label>
              <NativeSelect
                id="directory-plan"
                value={addons.directories}
                onChange={e => addon('directories', e.target.value as LaunchAddons['directories'])}
              >
                {[
                  ['none', 'No directory submissions'],
                  ['starter', 'Starter · 30+ directories · $99'],
                  ['pro', 'Pro · 60+ directories · $149'],
                  ['premium', 'Premium · 100+ directories · $199'],
                ].map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </details>
          <details className={styles.addon}>
            <summary>
              <div>
                <h3>Newsletter</h3>
                <p>Reach makers with a newsletter sponsorship.</p>
              </div>
              <ChevronDown />
            </summary>
            <div className={styles.addonContent}>
              <label className={styles.option}>
                <input type="checkbox" checked={addons.newsletter} onChange={e => addon('newsletter', e.target.checked)} />
                <span>
                  <strong>Weekly newsletter sponsor</strong>
                  <small>One issue</small>
                </span>
                <b>$49</b>
              </label>
            </div>
          </details>
          {paid && (
            <div className={styles.order}>
              <h2>Due today</h2>
              {premium && (
                <div>
                  <span>Premium</span>
                  <strong>$39</strong>
                  <button type="button" aria-label="Remove Premium" onClick={() => setPremium(false)}>
                    <X size={14} />
                  </button>
                </div>
              )}
              {addons.center && (
                <div>
                  <span>Product Center Ad</span>
                  <strong>$19</strong>
                  <button type="button" aria-label="Remove center ad" onClick={() => addon('center', false)}>
                    <X size={14} />
                  </button>
                </div>
              )}
              {addons.sidebar && (
                <div>
                  <span>Right Sidebar Ad</span>
                  <strong>$29</strong>
                  <button type="button" aria-label="Remove sidebar ad" onClick={() => addon('sidebar', false)}>
                    <X size={14} />
                  </button>
                </div>
              )}
              {addons.directories !== 'none' && (
                <div>
                  <span>Directory submission · {addons.directories}</span>
                  <strong>${{ starter: 99, pro: 149, premium: 199 }[addons.directories]}</strong>
                  <button type="button" aria-label="Remove directory submission" onClick={() => addon('directories', 'none')}>
                    <X size={14} />
                  </button>
                </div>
              )}
              {addons.newsletter && (
                <div>
                  <span>Newsletter sponsor</span>
                  <strong>$49</strong>
                  <button type="button" aria-label="Remove newsletter sponsor" onClick={() => addon('newsletter', false)}>
                    <X size={14} />
                  </button>
                </div>
              )}
              <div className={styles.total}>
                <span>Total</span>
                <strong>${total}</strong>
              </div>
              <Button type="button" disabled>
                {payText} and launch
                <ArrowRight />
              </Button>
              <p>
                <ShieldCheck size={13} />
                One-time, no subscription
              </p>
              <p className={styles.checkoutNotice}>Paid checkout is not available yet. Save a draft or choose “Launch free instead”.</p>
            </div>
          )}
        </section>

        <details className={styles.more}>
          <summary>
            <div>
              <h3>More details</h3>
              <p>Optional — categories, demo, pricing, audience, tech, social</p>
            </div>
            <ChevronDown />
          </summary>
          <div className={styles.fields}>
            {sectionTitle('Demo & links', 'Optional extras visitors can try.')}
            <label>
              Live Demo URL
              <Input type="url" name="demoUrl" placeholder="https://yourproduct.com/demo" />
            </label>

            {sectionTitle('Categories & tags', 'Help users find your product by categorizing it correctly.')}
            <label htmlFor="categories">
              Categories
              <Input id="categories" placeholder="Add category…" value={categoryQuery} onChange={e => setCategoryQuery(e.target.value)} />
            </label>
            <div className={styles.chips}>
              {categories
                .filter(c => c.name.toLowerCase().includes(categoryQuery.toLowerCase()))
                .map(c => (
                  <label key={c.id}>
                    <input
                      type="checkbox"
                      name="categoryIds"
                      value={c.id}
                      checked={selectedCategories.includes(c.id)}
                      disabled={!selectedCategories.includes(c.id) && selectedCategories.length >= 3}
                      onChange={e => setCategories(v => (e.target.checked ? [...v, c.id] : v.filter(id => id !== c.id)))}
                    />
                    {c.name}
                  </label>
                ))}
            </div>
            <small>Select up to 3 categories ({selectedCategories.length}/3 selected).</small>
            <ProductTags
              name="tags"
              label="Tags"
              placeholder="Add a tag…"
              values={lists.tags}
              onChange={tags => setLists(v => ({ ...v, tags: tags.slice(0, 3) }))}
              maxItems={3}
              maxLength={32}
            />

            {sectionTitle('Pricing', 'How much does your product cost?')}
            <label>
              Pricing Model
              <NativeSelect name="pricingType" value={pricing} onChange={e => setPricing(e.target.value as PricingType)}>
                <option value="free">Free</option>
                <option value="freemium">Freemium</option>
                <option value="paid">Paid</option>
                <option value="open_source">Open Source</option>
              </NativeSelect>
            </label>
            <div className={styles.socials}>
              <label htmlFor="startingPrice">
                Starting price (optional)
                <Input id="startingPrice" name="startingPrice" type="number" min="0" max="1000000" step="0.01" placeholder="e.g. 19" />
              </label>
              <label htmlFor="currency">
                Currency
                <Input id="currency" name="currency" maxLength={3} defaultValue="USD" />
              </label>
            </div>

            {sectionTitle('Target & value', 'Who is this for and what problem does it solve?')}
            <label>
              Target Audience
              <Input name="targetAudience" placeholder="e.g. indie hackers, marketing teams" />
            </label>
            <label htmlFor="audience">Audience tags</label>
            <div className={styles.chips} id="audience">
              {audiences.map(a => (
                <label key={a}>
                  <input
                    type="checkbox"
                    checked={lists.audience.includes(a)}
                    disabled={!lists.audience.includes(a) && lists.audience.length >= 3}
                    onChange={e =>
                      setLists(v => ({
                        ...v,
                        audience: e.target.checked ? [...v.audience, a] : v.audience.filter(x => x !== a),
                      }))
                    }
                  />
                  {a}
                </label>
              ))}
            </div>
            <input type="hidden" name="audience" value={lists.audience.join(',')} />
            {[
              ['problem', 'Problem It Solves'],
              ['solution', 'Your Solution'],
              ['unique', 'What Makes It Unique'],
            ].map(([name, label]) => (
              <label key={name} htmlFor={name}>
                {label}
                <Textarea id={name} name={name} rows={2} maxLength={2000} />
              </label>
            ))}

            {sectionTitle('Technical details', 'What platforms, stack, and alternatives apply?')}
            {[
              ['platforms', 'Platforms', 'Web, API, iOS'],
              ['tech', 'Tech Stack', 'Next.js, React, Postgres'],
              ['alternatives', 'Alternatives to', 'Notion, Linear, Zapier'],
            ].map(([name, label, placeholder]) => (
              <ProductTags
                key={name}
                name={name}
                label={label}
                placeholder={placeholder}
                values={lists[name] ?? []}
                onChange={values => setLists(v => ({ ...v, [name]: values }))}
                maxItems={name === 'tech' ? 12 : 20}
                maxLength={40}
              />
            ))}

            {sectionTitle('Links & social', 'Where can people find your product and follow your updates?')}
            <div className={styles.socials}>
              {socials.map(([name, label]) => (
                <label key={name}>
                  {label}
                  <Input name={name} type="url" placeholder="https://…" maxLength={500} />
                </label>
              ))}
            </div>
          </div>
        </details>

        <details className={styles.more}>
          <summary>
            <div>
              <h3>Advanced Optimization &amp; UTM Attribution</h3>
              <p>Boost discoverability with SEO, AI &amp; GEO fields plus referral tracking</p>
            </div>
            <ChevronDown />
          </summary>
          <div className={styles.fields}>
            {[
              ['seoTitle', 'SEO Title'],
              ['seoDescription', 'SEO Description'],
              ['useCases', 'Use Cases (comma separated)'],
            ].map(([name, label]) => (
              <label key={name} htmlFor={name}>
                {label}
                <Textarea id={name} name={name} rows={2} maxLength={name === 'seoTitle' ? 80 : 2000} />
              </label>
            ))}
            <div className={styles.utmBox}>
              <input type="hidden" name="utmEnabledPresent" value="1" />
              <label className="flex flex-row! items-center gap-2.5 text-xs font-medium text-gray-800">
                <input type="checkbox" name="utmEnabled" defaultChecked />
                Enable Smart UTM attribution on outbound clicks (human visitors only)
              </label>
              <div className={styles.socials}>
                <label htmlFor="utmSource">
                  utm_source
                  <Input id="utmSource" name="utmSource" maxLength={80} defaultValue="launchboard" placeholder="launchboard" />
                </label>
                <label htmlFor="utmCampaign">
                  utm_campaign (optional)
                  <Input id="utmCampaign" name="utmCampaign" maxLength={80} placeholder="Defaults to product slug" />
                </label>
              </div>
            </div>
            <p>Clear product facts help people and AI search assistants cite your listing accurately.</p>
          </div>
        </details>

        <section className={styles.section}>
          {sectionTitle('Launch Settings', 'When do you want to launch?')}
          <div className={styles.fields}>
            {weeks.length > 0 ? (
              <label>
                Scheduled Launch Week
                <NativeSelect name="launchWeek" defaultValue={weeks.find(w => !w.full)?.key || ''}>
                  <option value="">Next available week</option>
                  {weeks.map(w => (
                    <option key={w.key} value={w.key} disabled={w.full}>
                      {w.full ? w.label.replace(/\d+ free slots$/, 'Full') : w.label}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            ) : (
              <p>Launch availability is unavailable. Save a draft and try again.</p>
            )}
            <small>Each week allows up to 25 non-premium products. We pick the first week that still has a slot. Approval confirms your placement.</small>
            <p className={styles.upgrade}>
              {premium ? 'Premium launch = no free weekly cap after a verified upgrade.' : 'Free launch = weekly slot limits.'}{' '}
              {!premium && (
                <button type="button" onClick={() => choose('premium')}>
                  Upgrade
                  <ExternalLink size={11} />
                </button>
              )}
            </p>
          </div>
        </section>

        <section className={styles.insightSection} aria-label="AI Readiness and live preview">
          <div className={styles.readinessCard}>
            <div className={styles.readinessTop}>
              <div>
                <strong>AI &amp; Listing Readiness</strong>
                <small>Measures structured metadata for ChatGPT, Perplexity, Claude &amp; Google.</small>
              </div>
              <span className={styles.readinessScore}>{liveReadiness.listingScore}/85 pts</span>
            </div>
            <div className={styles.readinessBar} aria-hidden="true">
              <div style={{ width: `${Math.round((liveReadiness.listingScore / 85) * 100)}%` }} />
            </div>
            {missingChecks.length > 0 && (
              <div className={styles.readinessFixes}>
                {missingChecks.map(fix => (
                  <button key={fix.id} type="button" onClick={() => jumpToField(fix.fieldAnchor)}>
                    +{fix.maxPoints - fix.points} pts: {fix.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={styles.previewBox} aria-label="Live listing card preview">
            <div className={styles.previewHead}>
              <strong>Live feed preview</strong>
              <span>Updates as you type</span>
            </div>
            <div className={styles.previewCard}>
              <div className={styles.previewLogo}>
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="" width={48} height={48} />
                ) : (
                  <span>{fields.name.trim().slice(0, 1).toUpperCase() || 'P'}</span>
                )}
              </div>
              <div className={styles.previewCopy}>
                <h3>
                  <span>{fields.name || 'Your product name'}</span>
                  {premium && <BadgeCheck size={14} className={styles.previewVerified} aria-label="Premium badge preview" />}
                </h3>
                <p>{fields.tagline || 'Your concise 1-sentence tagline appears here.'}</p>
                <div className={styles.previewMeta}>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${PRICING_STYLE[pricing]}`}>
                    {PRICING_LABEL[pricing]}
                  </span>
                  {selectedCategoryNames.map(name => (
                    <span key={name} className={styles.previewCat}>
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {state && 'error' in state && (
          <p role="alert" className={styles.errorBanner}>
            {state.error}
          </p>
        )}

        <footer className={styles.footer}>
          <Link href="/dashboard/products">Cancel</Link>
          <Button variant="outline" name="intent" value="draft" disabled={busy}>
            <Save size={15} />
            Save as Draft
          </Button>
          <Button name="intent" value="submit" disabled={busy || paid}>
            {pending ? 'Saving…' : paid ? payText : 'Schedule Product'}
            <ArrowRight size={15} />
          </Button>
        </footer>

        {paid && (
          <div className={styles.sticky}>
            <div>
              <strong>
                {premium ? 'Premium' : 'Launch boosts'} · ${total}
                <small>one-time</small>
              </strong>
              <p>One payment for everything selected. Checkout coming soon.</p>
            </div>
            <Button type="button" disabled>
              {payText}
              <ArrowRight size={15} />
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
