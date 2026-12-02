import { sql } from './index';
import { adminEmails } from '../auth/admin-emails';
import { SITE } from '../site';

/** Added to the same transaction as submission creation/resubmission. */
export function submissionAlerts(productId: string, makerId: string) {
  const emails = adminEmails();
  return sql`
    with submission as (
      select p.id,coalesce(d.data->'pendingRevision'->>'name',p.name) as name from products p left join product_details d on d.product_id=p.id where p.id=${productId}::uuid and p.maker_id=${makerId}::uuid and (p.status='pending' or (p.status='approved' and d.data->'pendingRevision'->>'status'='pending'))
    ), admins as (
      select u.id from neon_auth."user" u
      where to_jsonb(u)->>'role'='admin' or lower(u.email)=any(${emails}::text[])
    ), notified as (
      insert into notifications(user_id,message,href)
      select a.id::uuid,p.name || ' has a submission or update waiting for review.', '/admin/products/' || p.id::text
      from submission p cross join admins a returning id
    ), recipients as (
      select distinct lower(u.email) as email from neon_auth."user" u
      where to_jsonb(u)->>'role'='admin' or lower(u.email)=any(${emails}::text[])
      union select unnest(${emails}::text[])
    )
    insert into email_outbox(recipient,subject,body)
    select r.email,regexp_replace(p.name,E'[\\r\\n]+',' ','g') || ' is waiting for review',
      p.name || ' has a submission or update waiting for review.' || E'\n\nReview this submission: ' || ${SITE.url + '/admin/products/'} || p.id::text
    from submission p cross join recipients r`;
}
