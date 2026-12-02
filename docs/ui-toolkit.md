# UI toolkit

The app uses shadcn/ui with the New York style, Lucide icons, Sonner notifications, and Motion for React. Keep the existing Launchboard visual language when adopting components.

## Add a component

Run `npx shadcn add <component>` from this project. Configuration lives in `components.json`; component source lives in `components/ui`. Review generated changes before using them.

`app/ui-theme.css` maps semantic Tailwind colors onto the existing palette. The legacy `--muted` and `--accent` variables are text colors: do not replace them with shadcn's default background colors. Keep new UI theme changes in the separate stylesheet.

## Notifications

The root layout mounts one Sonner toaster through `UIProvider`. In client components, import `toast` from `sonner`, then call `toast.success('Changes saved')` after a successful action. Keep form errors inline with the relevant field; a toast should not be the only way to recover from an error.

## Motion

Import animation components from `motion/react` only in client components that need them. `UIProvider` sets `reducedMotion="user"`. Use motion for state transitions and feedback; avoid adding entrance animations to every card. For custom animated sequences, use `useReducedMotion` and provide a static equivalent.

## Choosing components

Use shadcn controls for consistent focus states, dialogs, dropdowns, and forms. Sonner and Motion complement those controls rather than introducing a second competing design system. Installing the toolkit does not automatically redesign existing screens; migrate controls deliberately while preserving labels, keyboard behavior, and error feedback.

References: https://ui.shadcn.com/docs and https://motion.dev/docs/react-accessibility

## Product page adoption

The product detail page now uses shadcn Button for the website action, Textarea and Button in the discussion composer, and Radix-backed shadcn Dialog for both screenshot and discussion image viewers. Viewers have accessible titles/descriptions, Escape dismissal, focus trapping, and explicit focus restoration to the image button. ProductSectionNav tracks visible sections instead of permanently marking Overview active.

The detail page uses a wider desktop center column, white surfaces, slate text and a blue action color. These layout changes are scoped to product details; directory rows retain their existing layout. The discussion database migration remains separate from this presentation change. See discussion-preview.md for the isolated preview.

Validation: TypeScript and all 69 existing tests pass. The discussion integration script passes against the isolated preview. Browser checks cover desktop and 390px mobile without horizontal overflow, image viewer opening, Escape dismissal, restored focus on the original image button, and section navigation tracking Discussion.

## 21st MCP

The Windows user configuration registers `21st` at `https://21st.dev/api/mcp`, using `API_KEY_21ST` as its bearer-token environment variable. The token is persisted in the Windows user environment, outside the repository. Restart Codex to inherit that environment variable and discover the server tools.

On 2026-10-23 the authenticated MCP initialize and tools/list requests succeeded. Component search returned `21st search failed: catalog search failed` for both discussion and image-gallery queries, so no 21st component source was retrieved or incorporated. The UI uses the official shadcn registry components instead. Generated utility imports were corrected to the project's existing `@/lib/utils` helper; the temporary CLI and redundant `cn` package were removed.

## Product detail polish — 2026-10-24

The existing `/products/[slug]` page uses shadcn Card, CardHeader and CardContent for its header and detail panels, Badge for linked categories and metadata, outline Button actions, and a Radix-backed shadcn Accordion for FAQ and listing tools. The review empty state and community summary have consistent spacing and responsive styling. The product submission form and other sidebar routes are outside this pass.

Validation: TypeScript passes; the existing ScrollLaunch page responds with HTTP 200 on port 3003. Browser checks confirm FAQ expansion, screenshot dialog opening and Escape dismissal, and no horizontal overflow at a 390px viewport. Preview build output is ignored.

## Product gallery, sharing and navigation — 2026-10-24

- Adapted Default Carousel by shadcnui-blocks: https://21st.dev/@shadcnui-blocks/components/carousel-01. Its shadcn Carousel dependency is checked in with Embla; only the required dependency was added. Existing shared UI primitives were preserved. ProductGallery adds original screenshot sources, contain sizing, arrows, pagination, reduced motion and the existing accessible fullscreen viewer. Single images hide carousel controls. Closing the viewer restores focus to the currently selected screenshot.
- Adapted Share Button by reuno-ui: https://21st.dev/@reuno-ui/components/share-button. The compact reveal is click/touch/keyboard accessible, with labelled copy/X/LinkedIn actions, correct canonical URLs, clipboard success/error feedback, Escape dismissal and outside-click closing. Sharing opens a compose page rather than posting automatically.
- Tabs Subtle source retrieval was denied by the two-per-day 21st free quota. ProductSectionNav is independently authored using the installed Motion library and the catalog's pill-navigation concept; it does not contain the unavailable component's source. Links retain hashes and visible sections, and scroll/resize tracking updates the active indicator. Reduced-motion preferences disable indicator animation.
- Added shadcn-style semantic Home / Products / current-product breadcrumbs with links and aria-current.

Browser validation: copy link and feedback, share URL encoding, anchor navigation, single-image control hiding, three-image previous/next and pagination, fullscreen navigation and Escape focus restoration. A temporary local gallery fixture was removed after checking. The actual product page and fixture fit a 390px viewport without horizontal overflow.

## Browser feedback refinements — 2026-10-24

Replaced the community summary strip with three shadcn Card/CardContent panels for support, reviews and discussion. Reviews and discussion remain whole-card links; upvote totals remain factual. Moved launch-week metadata out of the action row into a linked calendar badge above the product name, displaying a readable week and year. Removed the gallery heading, subtitle and single-image counter. The retrieved 21st Default Carousel now displays full-width screenshots with overlaid previous/next controls for multiple images and centered pagination below. Kept contain sizing to preserve the complete screenshot, as well as fullscreen viewing and keyboard support.

## Product information and right rail — 2026-10-24

The product details sidebar uses shadcn CardHeader/CardContent sections with Lucide icons for pricing, audience, platforms, use cases, tags, technology and alternatives. Pricing is a prominent linked row. The contributor card has a labelled header and initials avatar without implying verified identity. Empty detail groups remain hidden and existing discovery links are preserved. RightRail now uses shadcn buttons with Megaphone and Flame icons, an accessible streak tooltip, and a matching megaphone in the advertisement placeholder. Toolbar styles are scoped to RightRail.module.css.

Validation: TypeScript passes. Browser inspection confirms desktop alignment and readable information cards at 390px without horizontal overflow.

## Product information table — 2026-10-24

Replaced the sidebar detail cards with the existing shadcn Table component below the product description. Full-width attribute/details rows use scoped row headers, subtle separators, wrapping linked values, a pricing badge and a contributor row. Empty attributes stay hidden. This supersedes the earlier sidebar presentation; the right-rail toolbar remains unchanged. Reference: https://ui.shadcn.com/docs/components/radix/table.
