'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { safelyDispatchReviewEmails } from '@/lib/email-outbox';
import { refreshListingReadiness } from '@/lib/agent-telemetry-db';
import { sanitizeUtmToken } from '@/lib/attribution';
import {productInput,draftInput} from '@/lib/product-input';
import {readScreenshotImages} from '@/lib/product-media';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import {
  createSubmission,
  deleteOwnProduct,
  reviewSubmission,
  updateOwnProduct,
} from '@/lib/db/writes';
import {moderationInput} from '@/lib/moderation';
import { requestedLaunchWeek } from '@/lib/launch-policy';
import { readLaunchOrder } from '@/lib/launch-offers';

export type ProductFormState = { error: string } | { ok: true } | null;

function readCategories(formData: FormData): string[] {
  return formData.getAll('categoryIds').map(String).filter(Boolean);
}

function readExtra(form:FormData):Record<string,unknown>{
  const data:Record<string,unknown>={};
  for(const key of ['tags','tech','platforms','alternatives','audience','useCases']) data[key]=String(form.get(key)??'').split(/[,\n]/).map(v=>v.trim()).filter(Boolean).slice(0,20).map(v=>v.slice(0,500));
  for(const key of ['video','problem','solution','unique','seoTitle','seoDescription','launchWeek']) data[key]=String(form.get(key)??'').trim().slice(0,2000);
  data.screenshots=readScreenshotImages(form);
  const price=String(form.get('startingPrice')??'').trim();
  if(price&&(!Number.isFinite(Number(price))||Number(price)<0||Number(price)>1000000))throw new Error('Enter a valid starting price, or leave it blank.');
  data.startingPrice=price?Number(price):null;
  const currency=String(form.get('currency')??'USD').trim().toUpperCase();
  if(price&&!/^[A-Z]{3}$/.test(currency))throw new Error('Use a three-letter currency code such as USD.');
  data.currency=currency;
  data.launchOrder=readLaunchOrder(form);
  for(const key of ['demoUrl','twitter','github','productHunt','discord','linkedin','appStore','playStore','chromeExtension']){
    const value=String(form.get(key)??'').trim();
    if(value&&!productInput.shape.website.safeParse(value).success)throw new Error(`Enter a valid https URL for ${key}.`);
    data[key]=value.slice(0,500);
  }
  data.targetAudience=String(form.get('targetAudience')??'').trim().slice(0,500);
  data.launchWeek=requestedLaunchWeek(form.get('launchWeek'));
  data.seoTitle=String(data.seoTitle||form.get('name')||'').slice(0,80);
  data.seoDescription=String(data.seoDescription||form.get('description')||form.get('tagline')||'').slice(0,200);
  data.utmEnabled=form.get('utmEnabledPresent')==='1'?form.get('utmEnabled')==='on':true;
  data.utmSource=sanitizeUtmToken(form.get('utmSource'))||'launchboard';
  data.utmCampaign=sanitizeUtmToken(form.get('utmCampaign'));
  return data;
}

export async function submitProduct(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/dashboard/products/new');

  const draft=formData.get('intent')==='draft';
  try{if(!draft&&readLaunchOrder(formData).total>0)return {error:'Paid checkout is not available yet. Save a draft or choose Launch free instead.'};}catch(error){return {error:(error as Error).message};}

  const parsed = (draft?draftInput:productInput).safeParse({
    name: formData.get('name') || (draft?'Untitled product':''),
    tagline: formData.get('tagline') ?? '',
    description: formData.get('description') ?? '',
    website: formData.get('website'),
    logoUrl: formData.get('logoUrl') ?? '',
    pricingType: formData.get('pricingType'),
    categoryIds: readCategories(formData),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form and try again.' };
  }

  let extra:Record<string,unknown>;try{extra=readExtra(formData);}catch(e){return{error:(e as Error).message};}
  extra.submissionFlow='scrolllaunch-v1';
  const productId = await createSubmission({
    ...parsed.data,
    makerId: user.id,
    makerName: user.name,
    status:draft?'draft':'pending',extra,
  });
  if (!draft) after(safelyDispatchReviewEmails);
  after(() => refreshListingReadiness(productId));

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/products');
  revalidatePath('/', 'layout');
  revalidatePath('/admin', 'layout');
  revalidatePath('/admin/products');
  redirect(draft?'/dashboard/products?status=draft':`/dashboard/products/${productId}/status?submitted=1`);
}

export async function updateProduct(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/dashboard');

  const productId = String(formData.get('productId') ?? '');
  if (!productId) return { error: 'Missing product.' };

  const draft=formData.get('intent')==='draft';
  const parsed = (draft?draftInput:productInput).safeParse({
    name: formData.get('name')||(draft?'Untitled product':''),
    tagline: formData.get('tagline'),
    description: formData.get('description') ?? '',
    website: formData.get('website'),
    logoUrl: formData.get('logoUrl') ?? '',
    pricingType: formData.get('pricingType'),
    categoryIds: readCategories(formData),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form and try again.' };
  }

  let extra:Record<string,unknown>;try{extra=readExtra(formData);}catch(e){return{error:(e as Error).message};}
  const updated = await updateOwnProduct(productId, user.id, {...parsed.data,extra,status:draft?'draft':'pending'});
  if (!updated) return { error: 'That product is not yours to edit.' };
  if (!draft) after(safelyDispatchReviewEmails);
  after(() => refreshListingReadiness(productId));

  revalidatePath('/dashboard');
  revalidatePath('/products');
  revalidatePath('/dashboard/products');
  revalidatePath('/', 'layout');
  revalidatePath('/admin', 'layout');
  revalidatePath('/admin/products');
  revalidatePath(`/dashboard/products/${productId}/status`);
  redirect(draft?'/dashboard/products?status=draft':`/dashboard/products/${productId}/status?updated=1`);
}

export async function deleteProduct(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/dashboard');

  const productId = String(formData.get('productId') ?? '');
  if (productId) await deleteOwnProduct(productId, user.id);

  revalidatePath('/dashboard');
  revalidatePath('/products');
  redirect('/dashboard?deleted=1');
}

export async function moderateProduct(formData: FormData) {
  const result = await reviewProduct(null, formData);
  if (result?.error) redirect('/admin?result=invalid');
}

export type ModerationState = { error: string } | null;
export async function reviewProduct(_previous: ModerationState, formData: FormData): Promise<ModerationState> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/admin');
  if (!isAdmin(user)) return {error:'Admin access is required to review submissions.'};

  const productId = String(formData.get('productId') ?? '');
  const parsed = moderationInput.safeParse({productId,decision:formData.get('decision')??formData.get('action'),reason:String(formData.get('reason')??'')});
  if (!parsed.success) return {error:parsed.error.issues[0]?.message??'Review the decision and try again.'};
  const {decision,reason} = parsed.data;
  let changed:boolean;
  try{changed=await reviewSubmission(productId,decision,reason,user.id,String(formData.get('revisionUpdatedAt')??'')||undefined);}
  catch(error){return {error:error instanceof Error?error.message:'The launch could not be approved. Try again.'};}
  if (!changed) return {error:'This submission has already been reviewed or is no longer in the queue. Refresh to see its current status.'};
  after(safelyDispatchReviewEmails);
  after(() => refreshListingReadiness(productId));

  revalidatePath('/admin', 'layout');
  revalidatePath('/admin/products');
  revalidatePath('/');
  revalidatePath('/products');
  revalidatePath('/dashboard/products');
  revalidatePath('/', 'layout');
  revalidatePath('/dashboard/notifications');
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath(`/dashboard/products/${productId}/status`);
  redirect(`/admin/products?result=${decision==='approve'?'approved':decision==='reject'?'rejected':'changes-requested'}`);
}
