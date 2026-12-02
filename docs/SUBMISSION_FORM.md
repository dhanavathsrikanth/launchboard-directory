# ScrollLaunch-style submission page

The create route uses `ScrollLaunchForm` with the same section order and reference design: URL autofill, essentials, media, boost bundles, Free/Premium comparison, homepage ads, directory submission, newsletter, order summary, More details, Advanced Optimization, Launch Settings, and footer/sticky payment action.

Premium is selected initially. Bundles quote Premium $39, Growth $217, and Takeover $335. Custom extras and removals update totals. The server recomputes the quote and does not grant Premium based on a form value. Paid checkout is unavailable until a merchant integration is supplied; paid submission attempts fail without creating an order or launching a product. Drafts and the free submission path remain usable. AI writing buttons are unavailable; URL autofill uses the existing website metadata importer.

New submissions require a name, tagline (80 characters maximum), website, and safe logo. Description and up to three categories are optional. Social links, audience, demo, pricing and discovery details persist in the existing product details JSON. Drafts may remain incomplete.

New free submissions use `submissionFlow: scrolllaunch-v1`. Their status page provides badge markup before approval. Badge checks support the signed-in owner of a pending product. Approval verifies a followed homepage link to the product page and binds that result to the submitted website in the guarded database statement. Trusted Premium bypasses the requirement. Existing products retain their earlier terms.

For new free listings, the public product-page link is followed while a successful badge check is fresh. Checks refresh on access after seven days; failed checks retry after ten minutes or immediately through the maker's checker. A changed website invalidates the cache. Public access checks the published website, while approval checks the proposed revision website.

Validation: TypeScript, the unit test suite, the rollback-only launch-capacity script, desktop/mobile browser checks, bundle selection/removal, optional sections and empty-form validation. Test fixture transactions do not commit products, notifications, or emails.
