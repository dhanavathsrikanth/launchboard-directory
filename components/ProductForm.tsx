'use client';

import { useActionState, useState } from 'react';
import {importListingWebsite} from '@/lib/actions/listing-import';
import { PRICING_LABEL, type PricingType } from '@/lib/site';
import type { ProductFormState } from '@/lib/actions/products';

const initial: ProductFormState = null;

const PRICING_ORDER: PricingType[] = ['free', 'freemium', 'paid', 'open_source'];

export function ProductForm({
  action,
  mode,
  categories,
  product,
  extra = {},
  selectedCategoryIds = [],
}: {
  action: (state: ProductFormState, formData: FormData) => Promise<ProductFormState>;
  mode: 'create' | 'edit';
  extra?: Record<string,unknown>;
  selectedCategoryIds?: string[];
  categories?: { id: string; name: string }[];
  product?: {
    id: string;
    status?:string;
    name: string;
    tagline: string;
    description: string | null;
    website: string;
    logoUrl: string | null;
    pricingType: PricingType;
  };
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  const [logo, setLogo] = useState(product?.logoUrl ?? '');
  const [fields,setFields]=useState({name:product?.name??'',tagline:product?.tagline??'',description:product?.description??'',website:product?.website??''});
  const [source,setSource]=useState(''),[importing,setImporting]=useState(false),[importMessage,setImportMessage]=useState('');
  async function fillWebsite(){setImporting(true);setImportMessage('');try{const result=await importListingWebsite(source);if(result.error){setImportMessage(result.error);return;}setFields(v=>({...v,...Object.fromEntries(Object.entries({name:result.name,tagline:result.tagline,description:result.description,website:result.website}).filter(([,value])=>value))}));if(result.logoUrl)setLogo(result.logoUrl);setImportMessage('Website details imported. Review the text and image before submitting.');}catch{setImportMessage('Could not import this website. Enter your details below.');}finally{setImporting(false);}}


  const input =
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-200';

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {mode==='create'&&<section className="workspace-import"><h2>Start with your website</h2><p>Import the page title, description and social image, then review and edit your listing.</p><label htmlFor="import-website" className="sr-only">Website to import</label><div className="mt-3 flex flex-wrap gap-2"><input id="import-website" type="url" value={source} onChange={e=>setSource(e.target.value)} className={input+' min-w-0 flex-1'} placeholder="https://yourproduct.com"/><button type="button" onClick={fillWebsite} disabled={importing||!source.trim()} className="button-primary">{importing?'Reading website…':'Import website details'}</button></div>{importMessage&&<p role="status" className="mt-3 text-xs">{importMessage}</p>}</section>}
      <div className="launch-form-preview"><span className="section-label mb-2!">Listing preview</span><h2>{fields.name||'Your product name'}</h2><p>{fields.tagline||'One clear sentence about what your product does.'}</p><small>{fields.website||'Your official website'}</small></div>
      <h2 className="text-sm font-semibold">The essentials</h2>
      {product ? <input type="hidden" name="productId" value={product.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-gray-600">
            Product name
          </label>
          <input
            id="name"
            name="name"
            required
            maxLength={80}
            value={fields.name}
            onChange={e=>setFields(v=>({...v,name:e.target.value}))}
            placeholder="Acme Analytics"
            className={input}
          />
        </div>
        <div>
          <label htmlFor="website" className="mb-1.5 block text-xs font-medium text-gray-600">
            Website
          </label>
          <input
            id="website"
            name="website"
            type="url"
            required
            value={fields.website}
            onChange={e=>setFields(v=>({...v,website:e.target.value}))}
            placeholder="https://example.com"
            className={input}
          />
        </div>
      </div>

      <div>
        <label htmlFor="tagline" className="mb-1.5 block text-xs font-medium text-gray-600">
          Tagline <span className="text-gray-400">(one line, max 140)</span>
        </label>
        <input
          id="tagline"
          name="tagline"
          required
          maxLength={140}
          value={fields.tagline}
            onChange={e=>setFields(v=>({...v,tagline:e.target.value}))}
          placeholder="Privacy-first analytics for indie SaaS"
          className={input}
        />
      </div>

      <div>
        <label htmlFor="description" className="mb-1.5 block text-xs font-medium text-gray-600">
          Description <span className="text-gray-400">(optional)</span>
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          maxLength={2000}
          value={fields.description}
            onChange={e=>setFields(v=>({...v,description:e.target.value}))}
          placeholder="What does it do, who is it for, and why did you build it?"
          className={input}
        />
      </div>

      <p className="text-right text-[10px] text-gray-400">Tagline {fields.tagline.length}/140 · Description {fields.description.length}/2000</p>
      <h2 className="text-sm font-semibold">Media and pricing</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="logoUrl" className="mb-1.5 block text-xs font-medium text-gray-600">
            Logo URL <span className="text-gray-400">(optional)</span>
          </label>
          <input
            id="logoUrl"
            name="logoUrl"
            type="url"
            value={logo}
            onChange={(event) => setLogo(event.target.value)}
            placeholder="https://example.com/logo.png"
            className={input}
          />
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo}
              alt="Logo preview"
              width={48}
              height={48}
              className="mt-2 h-12 w-12 rounded-lg object-cover ring-1 ring-black/5"
            />
          ) : null}
        </div>
        <div>
          <label htmlFor="pricingType" className="mb-1.5 block text-xs font-medium text-gray-600">
            Pricing
          </label>
          <select
            id="pricingType"
            name="pricingType"
            defaultValue={product?.pricingType ?? 'free'}
            className={input}
          >
            {PRICING_ORDER.map((value) => (
              <option key={value} value={value}>
                {PRICING_LABEL[value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {categories ? (
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-gray-600">
            Categories <span className="text-gray-400">(pick at least one)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <label
                key={category.id}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors has-[:checked]:border-gray-900 has-[:checked]:bg-gray-900 has-[:checked]:text-white"
              >
                <input
                  type="checkbox"
                  name="categoryIds"
                  value={category.id}
                  defaultChecked={selectedCategoryIds.includes(category.id)}
                  className="sr-only"
                />
                {category.name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}


      {state && 'error' in state ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <details className="rounded-xl border border-gray-200 p-4">
        <summary className="cursor-pointer text-sm font-semibold">More details <span className="ml-2 text-xs font-normal text-gray-400">Categories, audience, tech, and media</span></summary>
        <div className="mt-5 space-y-4">
          {([['tags','Tags','AI, automation, productivity'],['tech','Tech stack','Next.js, React, Postgres'],['platforms','Platforms','Web, API, iOS'],['alternatives','Alternatives to','Notion, Trello'],['audience','Who is it for?','Founders, developers'],['useCases','Use cases','Team collaboration, project planning'],['screenshots','Screenshot URLs (up to 6)','https://example.com/screenshot.png']] as const).map(([key,label,placeholder])=><label className="block text-xs text-gray-600" key={key}>{label}<input className={input+' mt-2'} name={key} defaultValue={Array.isArray(extra[key])?(extra[key] as string[]).join(', '):''} placeholder={placeholder}/><small className="mt-1 block text-gray-400">Separate entries with commas.</small></label>)}
          {([['video','Video URL'],['problem','Problem you solve'],['solution','Your solution'],['unique','What makes it different']] as const).map(([key,label])=><label className="block text-xs text-gray-600" key={key}>{label}<textarea rows={2} name={key} className={input+' mt-2'} defaultValue={String(extra[key]??'')} maxLength={2000}/></label>)}
        </div>
      </details>
      <details className="rounded-xl border border-gray-200 p-4"><summary className="cursor-pointer text-sm font-semibold">Search & AI discovery</summary><div className="mt-5 space-y-4"><label className="block text-xs text-gray-600">SEO title<input name="seoTitle" maxLength={80} className={input+' mt-2'} defaultValue={String(extra.seoTitle??'')}/></label><label className="block text-xs text-gray-600">SEO description<textarea name="seoDescription" maxLength={200} className={input+' mt-2'} defaultValue={String(extra.seoDescription??'')}/></label></div></details>
      {(mode==='create'||product?.status==='draft')&&<button name="intent" value="draft" formNoValidate className="button-secondary mr-3" disabled={pending}>Save as draft</button>}

      <button
        type="submit"
        name="intent"
        value="submit"
        disabled={pending}
        className="inline-flex h-10 items-center justify-center rounded-xl bg-gray-900 px-5 text-sm font-medium text-gray-50 transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200 disabled:opacity-60"
      >
        {pending
          ? 'Saving…'
          : mode === 'create'
            ? 'Submit for review'
            : 'Save and submit for review'}
      </button>
    </form>
  );
}
