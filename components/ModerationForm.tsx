'use client';
import { useActionState } from 'react';
import { reviewProduct } from '@/lib/actions/products';
import styles from './LaunchWorkflow.module.css';

export function ModerationForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(reviewProduct, null);
  return <form action={action} className={styles.card} noValidate>
    <input type="hidden" name="productId" value={productId} />
    <h2>Review decision</h2><p className={styles.copy}>Approve to publish on the current week’s board, request changes, or reject this submission. The maker receives your decision and feedback by email and in-app notification.</p>
    <label className={styles.reviewLabel} htmlFor="reason">Reason or feedback to the maker <span>Required for rejection or changes; at least 10 characters</span></label>
    <textarea id="reason" name="reason" rows={4} maxLength={1000} placeholder="Explain what needs to change so the maker can resubmit." className={styles.textarea} disabled={pending} />
    {state?.error && <p role="alert" className={styles.error}>{state.error}</p>}
    <div className={styles.actions}><button disabled={pending} name="decision" value="approve" className="button-primary">{pending ? 'Saving decision…' : 'Approve and publish'}</button><button disabled={pending} name="decision" value="request_changes" className="button-secondary">Request changes</button><button disabled={pending} name="decision" value="reject" className="button-secondary">Reject submission</button></div>
  </form>;
}
