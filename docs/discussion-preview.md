# Threaded discussion preview

The implementation is ready and verified against an isolated copy of the database. The main database has not been migrated because Neon's migration completion tool explicitly requires user confirmation.

- Preview: http://localhost:3002/products/scrolllaunch#comments
- Existing app: http://localhost:3001
- Project: `hidden-frost-67222371`
- Main branch: `br-dry-meadow-b4cfavp1`
- Test branch: `br-cold-wildflower-b4mpaw5q`
- Prepared migration ID: `6571ac98-4591-46f7-875a-88fb51386797`
- Preview credentials: ignored `.env.discussion-preview.local`
- Preview build directory: `.next-launchboard-discussion`

## Changes

`0003_discussion_threads.sql` adds the optional comment parent reference plus image, like and daily view tables. `0004_discussion_image_order.sql` preserves attachment order and indexes image lookups. Existing comments remain root posts. Images are bounded, decoded and re-encoded as WebP on the server; only PNG, JPEG and WebP uploads are accepted. No external image URLs or video uploads are accepted.

Public threads support replies, likes, image enlargement, attachment descriptions, newest/most-liked sorting, paginated posts/replies and post permalinks. The activity panel reports actual posts, replies, participants, likes and views. Views count a visible post once per browser per UTC day; this is not a unique-people metric.

The preview has one image post, one reply and a like made through the browser for verification. These test-branch records should not be copied into the main database.

## Current presentation

Public discussion counters and the Activity panel have been removed. Mention autocomplete, profile links, reply prefilling and deduplicated in-app notifications are described in discussion-mentions.md. The client no longer sends post-view tracking requests. Existing image posts and replies remain intact.

## Validation

- `npx tsc --noEmit` passes.
- `GOMAXPROCS=2 npx tsx --test --test-concurrency=1 tests/*.test.ts`: 69 pass.
- `npx tsx scripts/verify-discussion.ts` passes against port 3002. It verifies image/post/reply/like persistence, anonymous like state, image MIME and nosniff headers, same-origin view protection, daily view deduplication, malformed inputs and private-product access.
- Browser: image paste with alt text, posting, liking, replying, expanding replies, image viewer and Escape; desktop and 390px mobile, no horizontal overflow.
- The main database's Drizzle ledger contains migrations 0–2 only. Both new migrations are tested on the preview branch.

## After user approval

1. Apply the checked-in migrations with Drizzle using the existing main connection, with a direct rather than pooled hostname for that command. Keep `.env.local` unchanged. `npx drizzle-kit migrate` should apply only migrations 3 and 4.
2. Verify port 3001 renders the threaded discussion and preserves the existing comment. Test data belongs to the preview branch, so it should not appear in the main discussion.
3. Stop the port 3002 preview process before removing its branch.
4. Call `complete_database_migration` with `apply_changes: false` to clean up the prepared test branch, since Drizzle has already applied and recorded the migrations. Pass all original preparation context values exactly. The original `migration_sql` is the complete contents of `0003_discussion_threads.sql`, including its final newline. Do not apply that SQL a second time through the completion tool.

The fallback in `ProductExtras` preserves the existing discussion on an unmigrated database. Other database failures are rethrown rather than hidden.
