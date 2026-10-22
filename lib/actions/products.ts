'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {productInput,draftInput} from '@/lib/product-input';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import {
  approveProduct,
  createSubmission,
  deleteOwnProduct,
  rejectProduct,
  updateOwnProduct,
} from '@/lib/db/writes';
import { slugifyProduct } from '@/lib/site';

export type ProductFormState = { error: string } | { ok: true } | null;

function readCategories(formData: FormData): string[] {
  return formData.getAll('categoryIds').map(String).filter(Boolean);
}

function readExtra(form:FormData):Record<string,unknown>{
  const data:Record<string,unknown>={};
  for(const key of ['tags','tech','platforms','alternatives','audience','screenshots','useCases']) data[key]=String(form.get(key)??'').split(/[,\n]/).map(v=>v.trim()).filter(Boolean).slice(0,key==='screenshots'?6:20).map(v=>v.slice(0,500));
  for(const key of ['video','problem','solution','unique','seoTitle','seoDescription','launchWeek']) data[key]=String(form.get(key)??'').trim().slice(0,2000);
  for(const key of ['screenshots']) if((data[key] as string[]).some(v=>!/^https?:\/\//i.test(v))) throw new Error('Use http or https URLs for screenshots.');
  return data;
}

export async function submitProduct(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/dashboard/products/new');

  const draft=formData.get('intent')==='draft';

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
  await createSubmission({
    ...parsed.data,
    makerId: user.id,
    makerName: user.name,
    status:draft?'draft':'pending',extra,
  });

  redirect(draft?'/dashboard/products?status=draft':'/dashboard?submitted=1');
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

  revalidatePath('/dashboard');
  revalidatePath('/products');
  redirect(draft?'/dashboard/products?status=draft':'/dashboard?updated=1');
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
  const user = await getCurrentUser();
  if (!isAdmin(user)) redirect('/dashboard');

  const productId = String(formData.get('productId') ?? '');
  const action = String(formData.get('action') ?? '');

  if (productId && action === 'approve') await approveProduct(productId);
  if (productId && action === 'reject') await rejectProduct(productId);

  revalidatePath('/admin');
  revalidatePath('/');
  revalidatePath('/products');
  redirect('/admin');
}
