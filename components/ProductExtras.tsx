import { getDiscussion } from '@/lib/discussion-data';
import { getCurrentUser } from '@/lib/auth/session';
import { ProductTracker } from './ProductTracker';
import { ProductDiscussion } from './ProductDiscussion';
import { getComments } from '@/lib/directory-data';
import { CommentForm } from './WorkspaceForms';
import styles from './ProductDetail.module.css';
import Link from 'next/link';
import { productLaunchIsOpen } from '@/lib/db/launch-capacity';

export async function ProductExtras({id,slug,website}:{id:string;slug:string;website?:string}) {
  if(!await productLaunchIsOpen(id))return <><ProductTracker slug={slug} website={website}/><section className={styles.section} id="comments"><h2>Discussion opens on launch day</h2><p>Come back when this product’s launch week starts, Monday at 00:00 UTC.</p></section></>;
  const user=await getCurrentUser();
  try {
    const data=await getDiscussion(id,user?.id ?? null);
    return <><ProductTracker slug={slug} website={website}/><ProductDiscussion key={id} productId={id} slug={slug} initial={data} user={user?{id:user.id,name:user.name}:null}/></>;
  } catch(error) {
    // Keep existing discussions available while the additive migration awaits approval.
    const failure=error as {code?:string;cause?:{code?:string}};
    if(!['42P01','42703'].includes(failure.code ?? failure.cause?.code ?? ''))throw error;
    const comments=await getComments(id);
    return <><ProductTracker slug={slug} website={website}/><section className={styles.section} id="comments"><h2>Discussion</h2>{user?<CommentForm productId={id}/>:<Link className={styles.secondary} href={`/auth/sign-in?next=${encodeURIComponent(`/products/${slug}#comments`)}`}>Sign in to join the discussion</Link>} {comments.map(comment=><article key={String(comment.id)} className={styles.review}><strong>{String(comment.author_name)}</strong><p>{String(comment.body)}</p></article>)}</section></>;
  }
}
