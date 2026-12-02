import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import {ScrollLaunchForm} from '@/components/ScrollLaunchForm';
import {getCurrentUser} from '@/lib/auth/session';
import {getCategories} from '@/lib/db/queries';
import {getLaunchWeekOptions} from '@/lib/db/launch-capacity';
import {SITE} from '@/lib/site';

export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Launch a product',description:`Submit a product to ${SITE.name}.`};
export default async function NewProductPage(){
 const user=await getCurrentUser();
 if(!user)redirect('/auth/sign-in?next=/dashboard/products/new');
 const [categories,weeks]=await Promise.all([getCategories(true),getLaunchWeekOptions()]);
 return <ScrollLaunchForm categories={categories} weeks={weeks}/>;
}
