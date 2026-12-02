# Weekly launch policy

The directory allows 25 free launches per ISO week across the platform. Weeks use Monday 00:00 UTC through Sunday 23:59:59 UTC. Approved product pages remain public after their launch week.

Makers choose a preferred week from 52 weeks of availability. Drafts and pending submissions do not reserve slots. Approval confirms the chosen week, or assigns the next available week if the preference is full or elapsed. The actual assignment is saved in product details and included in the approval notification/email. Existing approved listings are not moved or removed, including historical weeks with more than 25 entries.

All application approval paths serialize using a transaction advisory lock. Capacity is counted in a subsequent READ COMMITTED statement, so an approval waiting for the lock sees the preceding approval's committed launch. Placing the lock inside that same count statement would risk a stale snapshot. Updates to approved products do not allocate another slot or move the existing launch week.

Only trusted existing `launches.premium` records bypass capacity. Maker form data does not set Premium status. Paid checkout/webhook verification is not implemented; Premium remains a reviewed placement request. Wire a verified payment entitlement into this policy before offering an automatic paid bypass.

Scheduled product pages are public after approval. Upvotes, new discussions and reviews open at the start of the assigned launch week; server checks enforce this independently of the UI. The newer ScrollLaunch-style submission flow additionally requires a badge for free publishing; see `SUBMISSION_FORM.md`. Existing listings retain their previous terms.

No schema migration is required. New scheduling metadata uses the existing product details JSON and launch records.

Validation:

- `npx tsx --test tests/launch-policy.test.ts tests/workspace.test.ts tests/moderation.test.ts`
- `npx tsx scripts/verify-launch-capacity.ts` tests last-slot allocation, full-week rollover, trusted Premium, approved edits and no-op approval against the configured database. Fixtures are entirely inside a deliberately rolled-back transaction and never commit. No real notification/email is created.
- `npx tsc --noEmit`
