import Link from 'next/link';
import { ExternalLink, Star, Check, HelpCircle, ArrowRight } from 'lucide-react';
import type { ProductDetail } from '@/lib/db/queries';
import { PRICING_LABEL, PRICING_STYLE, type PricingType } from '@/lib/site';
import { buildAttributedUrl, readUtmConfig } from '@/lib/attribution';
import { ComparisonPicker } from './ComparisonPicker';
import { CompareViewTracker } from './ProductTracker';

interface Props {
  productA: ProductDetail;
  productB: ProductDetail;
  extraA: Record<string, unknown>;
  extraB: Record<string, unknown>;
  allProducts: { slug: string; name: string; category?: string }[];
}

function parseArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.filter(item => typeof item === 'string') as string[];
  if (typeof val === 'string' && val.trim()) return val.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  return [];
}

export function ProductComparison({ productA, productB, extraA, extraB, allProducts }: Props) {
  const platformsA = parseArray(extraA.platforms);
  const platformsB = parseArray(extraB.platforms);
  const techA = parseArray(extraA.tech);
  const techB = parseArray(extraB.tech);
  const audienceA = String(extraA.targetAudience || extraA.audience || '');
  const audienceB = String(extraB.targetAudience || extraB.audience || '');
  const problemA = String(extraA.problem || '');
  const problemB = String(extraB.problem || '');
  const solutionA = String(extraA.solution || '');
  const solutionB = String(extraB.solution || '');

  const priceA = extraA.startingPrice !== null && extraA.startingPrice !== undefined && extraA.startingPrice !== ''
    ? `$${extraA.startingPrice} ${String(extraA.currency || 'USD')}`
    : PRICING_LABEL[productA.pricingType as PricingType];

  const priceB = extraB.startingPrice !== null && extraB.startingPrice !== undefined && extraB.startingPrice !== ''
    ? `$${extraB.startingPrice} ${String(extraB.currency || 'USD')}`
    : PRICING_LABEL[productB.pricingType as PricingType];
  const pairContext = `${productA.slug}-vs-${productB.slug}`;
  const utmA = readUtmConfig(extraA);
  const utmB = readUtmConfig(extraB);
  const utmUrlA = utmA.utmEnabled
    ? buildAttributedUrl(productA.website, { surface: 'compare_page', slug: productA.slug, context: pairContext, ...utmA })
    : undefined;
  const utmUrlB = utmB.utmEnabled
    ? buildAttributedUrl(productB.website, { surface: 'compare_page', slug: productB.slug, context: pairContext, ...utmB })
    : undefined;

  return (
    <div className="space-y-8 pb-16">
      <CompareViewTracker slugA={productA.slug} slugB={productB.slug} />
      {/* Dynamic Comparison Picker */}
      <ComparisonPicker
        products={allProducts}
        currentA={productA.slug}
        currentB={productB.slug}
      />

      {/* Side-by-side Hero Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Product A Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 font-bold text-lg border border-blue-100">
                  {productA.name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{productA.name}</h2>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${PRICING_STYLE[productA.pricingType as PricingType]}`}>
                      {PRICING_LABEL[productA.pricingType as PricingType]}
                    </span>
                    {productA.categories.length > 0 && (
                      <span className="text-xs text-gray-400">· {productA.categories[0]}</span>
                    )}
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center rounded-lg bg-gray-50 border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700">
                ▲ {productA.upvotes}
              </span>
            </div>

            <p className="mt-4 text-sm text-gray-600 leading-relaxed">{productA.tagline}</p>

            <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                <strong className="text-gray-900">{productA.reviewCount ? productA.reviewRatingAvg.toFixed(1) : 'No reviews'}</strong>
                {productA.reviewCount > 0 && <span>({productA.reviewCount})</span>}
              </span>
              <span>·</span>
              <span>Rank #{productA.rank || 1} ({productA.launchWeek})</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-4 border-t border-gray-100">
            <a
              href={productA.website}
              data-product-slug={productA.slug}
              data-track="website"
              data-surface="compare_page"
              data-context={pairContext}
              data-rival-slug={productB.slug}
              data-utm-url={utmUrlA}
              data-utm-disabled={utmA.utmEnabled ? undefined : '1'}
              target="_blank"
              rel={extraA.badgeFollowed === false ? 'noopener noreferrer nofollow' : 'noopener noreferrer'}
              className="button-primary text-xs no-underline! text-white! py-2 px-3.5 rounded-lg flex items-center gap-1.5"
            >
              Visit Website <ExternalLink className="size-3.5" />
            </a>
            <Link
              href={`/products/${productA.slug}`}
              className="button-secondary text-xs py-2 px-3.5 rounded-lg"
            >
              View Launch Profile →
            </Link>
          </div>
        </div>

        {/* Product B Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-purple-50 text-purple-700 font-bold text-lg border border-purple-100">
                  {productB.name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{productB.name}</h2>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${PRICING_STYLE[productB.pricingType as PricingType]}`}>
                      {PRICING_LABEL[productB.pricingType as PricingType]}
                    </span>
                    {productB.categories.length > 0 && (
                      <span className="text-xs text-gray-400">· {productB.categories[0]}</span>
                    )}
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center rounded-lg bg-gray-50 border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700">
                ▲ {productB.upvotes}
              </span>
            </div>

            <p className="mt-4 text-sm text-gray-600 leading-relaxed">{productB.tagline}</p>

            <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                <strong className="text-gray-900">{productB.reviewCount ? productB.reviewRatingAvg.toFixed(1) : 'No reviews'}</strong>
                {productB.reviewCount > 0 && <span>({productB.reviewCount})</span>}
              </span>
              <span>·</span>
              <span>Rank #{productB.rank || 1} ({productB.launchWeek})</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-4 border-t border-gray-100">
            <a
              href={productB.website}
              data-product-slug={productB.slug}
              data-track="website"
              data-surface="compare_page"
              data-context={pairContext}
              data-rival-slug={productA.slug}
              data-utm-url={utmUrlB}
              data-utm-disabled={utmB.utmEnabled ? undefined : '1'}
              target="_blank"
              rel={extraB.badgeFollowed === false ? 'noopener noreferrer nofollow' : 'noopener noreferrer'}
              className="button-primary text-xs no-underline! text-white! py-2 px-3.5 rounded-lg flex items-center gap-1.5"
            >
              Visit Website <ExternalLink className="size-3.5" />
            </a>
            <Link
              href={`/products/${productB.slug}`}
              className="button-secondary text-xs py-2 px-3.5 rounded-lg"
            >
              View Launch Profile →
            </Link>
          </div>
        </div>
      </div>

      {/* At-a-glance Verdict / Decision Matrix */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
          <span>⚡ Which one should you choose?</span>
        </h3>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed text-gray-700">
          <div className="p-3 bg-white/80 rounded-xl border border-blue-100">
            <strong className="block text-sm font-semibold text-blue-900 mb-1">Choose {productA.name} if:</strong>
            <p>
              You need a solution positioned around &ldquo;{productA.tagline}&rdquo; with {PRICING_LABEL[productA.pricingType as PricingType].toLowerCase()} pricing.
              {productA.upvotes >= productB.upvotes ? ` It has strong community traction on Launchboard with ${productA.upvotes} upvotes.` : ''}
            </p>
          </div>

          <div className="p-3 bg-white/80 rounded-xl border border-blue-100">
            <strong className="block text-sm font-semibold text-purple-900 mb-1">Choose {productB.name} if:</strong>
            <p>
              You prefer {productB.name}&apos;s approach to &ldquo;{productB.tagline}&rdquo; offering {PRICING_LABEL[productB.pricingType as PricingType].toLowerCase()} accessibility.
              {productB.upvotes > productA.upvotes ? ` It currently leads in community upvotes with ${productB.upvotes} supporters.` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Side-by-Side Matrix Table */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-xs">
        <div className="bg-gray-50/80 px-6 py-4 border-b border-gray-200">
          <h3 className="text-base font-bold text-gray-900">Side-by-Side Specification Matrix</h3>
          <p className="text-xs text-gray-500 mt-0.5">Deep comparison of pricing, platform support, and product capabilities.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/50">
                <th className="py-3 px-6 font-semibold text-gray-500 uppercase tracking-wider w-1/4">Criteria</th>
                <th className="py-3 px-6 font-semibold text-gray-900 w-3/8">{productA.name}</th>
                <th className="py-3 px-6 font-semibold text-gray-900 w-3/8">{productB.name}</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {/* Category 1: Commercials */}
              <tr className="bg-gray-50/30 font-semibold text-gray-900">
                <td colSpan={3} className="py-2.5 px-6 text-[11px] uppercase tracking-wider text-blue-700 bg-blue-50/50">
                  Pricing & Commercials
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-gray-500">Pricing Model</td>
                <td className="py-3 px-6 font-semibold text-gray-900">{PRICING_LABEL[productA.pricingType as PricingType]}</td>
                <td className="py-3 px-6 font-semibold text-gray-900">{PRICING_LABEL[productB.pricingType as PricingType]}</td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-gray-500">Starting Price</td>
                <td className="py-3 px-6 text-gray-900">{priceA}</td>
                <td className="py-3 px-6 text-gray-900">{priceB}</td>
              </tr>

              {/* Category 2: Platforms & Tech */}
              <tr className="bg-gray-50/30 font-semibold text-gray-900">
                <td colSpan={3} className="py-2.5 px-6 text-[11px] uppercase tracking-wider text-blue-700 bg-blue-50/50">
                  Platforms & Stack
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-gray-500">Supported Platforms</td>
                <td className="py-3 px-6 text-gray-900">
                  {platformsA.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {platformsA.map(p => (
                        <span key={p} className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-[11px]">{p}</span>
                      ))}
                    </div>
                  ) : 'Web'}
                </td>
                <td className="py-3 px-6 text-gray-900">
                  {platformsB.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {platformsB.map(p => (
                        <span key={p} className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-[11px]">{p}</span>
                      ))}
                    </div>
                  ) : 'Web'}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-gray-500">Built With / Stack</td>
                <td className="py-3 px-6 text-gray-900">
                  {techA.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {techA.map(t => (
                        <span key={t} className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[11px]">{t}</span>
                      ))}
                    </div>
                  ) : <span className="text-gray-400">—</span>}
                </td>
                <td className="py-3 px-6 text-gray-900">
                  {techB.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {techB.map(t => (
                        <span key={t} className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded text-[11px]">{t}</span>
                      ))}
                    </div>
                  ) : <span className="text-gray-400">—</span>}
                </td>
              </tr>

              {/* Category 3: Product Positioning */}
              <tr className="bg-gray-50/30 font-semibold text-gray-900">
                <td colSpan={3} className="py-2.5 px-6 text-[11px] uppercase tracking-wider text-blue-700 bg-blue-50/50">
                  Positioning & Target Fit
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-gray-500">Target Audience</td>
                <td className="py-3 px-6 text-gray-700">{audienceA || 'Indie makers, teams, and developers'}</td>
                <td className="py-3 px-6 text-gray-700">{audienceB || 'Indie makers, teams, and developers'}</td>
              </tr>
              {problemA || problemB ? (
                <tr>
                  <td className="py-3 px-6 font-medium text-gray-500">Problem Solved</td>
                  <td className="py-3 px-6 text-gray-700">{problemA || '—'}</td>
                  <td className="py-3 px-6 text-gray-700">{problemB || '—'}</td>
                </tr>
              ) : null}
              {solutionA || solutionB ? (
                <tr>
                  <td className="py-3 px-6 font-medium text-gray-500">Proposed Solution</td>
                  <td className="py-3 px-6 text-gray-700">{solutionA || '—'}</td>
                  <td className="py-3 px-6 text-gray-700">{solutionB || '—'}</td>
                </tr>
              ) : null}

              {/* Category 4: Community Traction */}
              <tr className="bg-gray-50/30 font-semibold text-gray-900">
                <td colSpan={3} className="py-2.5 px-6 text-[11px] uppercase tracking-wider text-blue-700 bg-blue-50/50">
                  Community Traction
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-gray-500">Launchboard Upvotes</td>
                <td className="py-3 px-6 font-semibold text-blue-600">▲ {productA.upvotes}</td>
                <td className="py-3 px-6 font-semibold text-purple-600">▲ {productB.upvotes}</td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-gray-500">Community Reviews</td>
                <td className="py-3 px-6 text-gray-900">
                  {productA.reviewCount > 0 ? `${productA.reviewRatingAvg.toFixed(1)} ★ (${productA.reviewCount} reviews)` : 'No reviews yet'}
                </td>
                <td className="py-3 px-6 text-gray-900">
                  {productB.reviewCount > 0 ? `${productB.reviewRatingAvg.toFixed(1)} ★ (${productB.reviewCount} reviews)` : 'No reviews yet'}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-gray-500">Official Links</td>
                <td className="py-3 px-6">
                  <a
                    href={productA.website}
                    target="_blank"
                    rel="noopener"
                    className="text-blue-600 hover:underline flex items-center gap-1"
                  >
                    {productA.name} official website <ExternalLink className="size-3" />
                  </a>
                </td>
                <td className="py-3 px-6">
                  <a
                    href={productB.website}
                    target="_blank"
                    rel="noopener"
                    className="text-blue-600 hover:underline flex items-center gap-1"
                  >
                    {productB.name} official website <ExternalLink className="size-3" />
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Comparison FAQ (SEO & AEO) */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-gray-900">Frequently Asked Questions</h3>

        <div className="space-y-3 text-xs leading-relaxed text-gray-600">
          <div className="rounded-lg bg-gray-50 p-4 border border-gray-100">
            <h4 className="font-semibold text-gray-900 mb-1">Is {productA.name} better than {productB.name}?</h4>
            <p>
              It depends on your workflow. {productA.name} specializes in {productA.tagline.toLowerCase()}, whereas {productB.name} focuses on {productB.tagline.toLowerCase()}.
              Review the pricing tiers and platform availability in the table above to choose the best match for your needs.
            </p>
          </div>

          <div className="rounded-lg bg-gray-50 p-4 border border-gray-100">
            <h4 className="font-semibold text-gray-900 mb-1">Are both products actively maintained?</h4>
            <p>
              Yes, both products are approved listings on Launchboard and maintain active creator profiles. You can check their individual product pages to see recent reviews and community discussions.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
