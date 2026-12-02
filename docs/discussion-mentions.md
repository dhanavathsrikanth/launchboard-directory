# Discussion mentions and public presentation

The discussion UI shows posts, image attachments, connected replies and Reply / Like / Share actions. It does not display like counts, reply counts, post totals, views, participant totals or an Activity analytics panel. Like state remains personal to the signed-in viewer. The client no longer sends post-view tracking requests. Existing database metrics remain compatible with older data and API consumers.

Typing `@` or pressing Mention opens an autocomplete picker. It supports arrow keys, Enter/Tab selection, Escape dismissal, mouse/touch selection, a loading state, retry and no-results guidance. Insertion replaces the token at the cursor while preserving surrounding text. Replying prefills the target's public handle and focuses the reply field. Ctrl/Cmd+Enter posts; plain Enter adds a line break unless selecting a suggestion.

Only existing public maker profiles are searchable: a saved username and an approved launch are required, matching the current maker-directory visibility rules. Lookup requires authentication and an approved product, returns at most eight public names/handles, and never returns account emails or private profile data. The preview had no public handles before testing; the empty state links to profile setup. No handle was permanently assigned to a real account.

The server extracts complete handles from the submitted body, resolves public profiles independently of the client, limits posts to ten unique mentions and renders matching handles as profile links. Email addresses, unsupported handles and unknown names remain plain text. As with existing maker URLs, links resolve using current handles; changing a handle does not rewrite historical post text.

One atomic transaction writes the post, images and in-app notifications. Maker, root author, direct reply target and mentioned people are deduplicated; the actor is excluded. Reply targets must belong to the same product and root conversation. Notifications link directly to the new post. The existing per-account advisory lock and ten-second cooldown apply to mentions too. No email or external message is sent.

No additional schema migration is needed for mentions. The base discussion migrations described in discussion-preview.md still await main-database approval.

## Verification

- TypeScript and all 73 tests pass, including mention parsing, mid-token replacement, email/invalid-handle exclusion, mention limits and notification-recipient deduplication.
- Browser checks verify a real autocomplete response, Enter insertion, caret position, picker dismissal and reply prefilling/focus. Public discussion counters are absent.
- The isolated preview script tests public lookup, private-profile exclusion, notification deduplication, cooldown atomicity and anonymous lookup protection. Its write checks deliberately roll back the complete transaction, leaving no test post or notification. Temporary handles are restored/removed by cleanup.
- Automatic approval rejected publishing a browser test post because the exact message was not explicitly approved. No browser test post was submitted. Verification used the rollback transaction instead.
- Desktop and 390px mobile have no horizontal overflow. The Mention button opens the picker, Escape closes it, and replies focus the field with the target handle prefilled. Temporary preview handles were removed and the original maker profile restored.
