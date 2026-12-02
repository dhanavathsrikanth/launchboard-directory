'use client';

import { useEffect } from 'react';
import {
  buildAttributedUrl,
  classifyEntrySurface,
  isDiscoverySurface,
  surfaceFromPathname,
  type DiscoverySurface,
} from '@/lib/attribution';

export function ProductTracker({ slug, website }: { slug: string; website?: string }) {
  useEffect(() => {
    const entry = classifyEntrySurface({
      referrer: document.referrer,
      search: window.location.search,
      website: website ?? '',
      currentOrigin: window.location.origin,
      currentSlug: slug,
    });
    fetch('/api/events', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        slug,
        kind: entry.isBadgeReferral ? 'badge_referral' : 'view',
        surface: entry.surface,
        context: entry.context,
        comparePair: entry.comparePair,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [slug, website]);
  return null;
}

export function CompareViewTracker({ slugA, slugB }: { slugA: string; slugB: string }) {
  useEffect(() => {
    const context = `${slugA}-vs-${slugB}`;
    fetch('/api/events', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        slug: slugA,
        kind: 'view',
        surface: 'compare_page',
        context,
        comparePair: [slugA, slugB],
      }),
      keepalive: true,
    }).catch(() => {});
  }, [slugA, slugB]);
  return null;
}

function resolveLinkSurface(link: Element): {
  surface: DiscoverySurface;
  context: string;
} {
  const explicitSurface = link.getAttribute('data-surface');
  const explicitContext = link.getAttribute('data-context') ?? '';
  if (isDiscoverySurface(explicitSurface)) {
    return { surface: explicitSurface, context: explicitContext };
  }
  const fallback = surfaceFromPathname(window.location.pathname);
  return { surface: fallback.surface, context: explicitContext || fallback.context };
}

function applyUtmToLink(link: HTMLAnchorElement) {
  if (link.dataset.utmDisabled === '1') return;
  if (link.dataset.utmUrl) {
    link.href = link.dataset.utmUrl;
    return;
  }
  const slug = link.getAttribute('data-product-slug');
  if (!slug) return;
  const canonical = link.dataset.canonicalHref || link.getAttribute('href') || '';
  if (!canonical) return;
  if (!link.dataset.canonicalHref) link.dataset.canonicalHref = canonical;
  const { surface, context } = resolveLinkSurface(link);
  link.href = buildAttributedUrl(canonical, { surface, slug, context });
}

export function WebsiteClickTracker() {
  useEffect(() => {
    const recordClick = (link: HTMLAnchorElement) => {
      const slug = link.getAttribute('data-product-slug');
      if (!slug) return;
      applyUtmToLink(link);
      const { surface, context } = resolveLinkSurface(link);
      const rivalSlug = link.getAttribute('data-rival-slug') || undefined;
      fetch('/api/events', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug, kind: 'click', surface, context, rivalSlug }),
        keepalive: true,
      }).catch(() => {});
    };

    const onPointerDown = (event: PointerEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[data-product-slug]')
          : null;
      if (link) applyUtmToLink(link);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter') return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[data-product-slug]')
          : null;
      if (link) applyUtmToLink(link);
    };

    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[data-product-slug]')
          : null;
      if (link) recordClick(link);
    };

    const onAuxClick = (event: MouseEvent) => {
      if (event.button !== 1) return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[data-product-slug]')
          : null;
      if (link) recordClick(link);
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('click', onClick);
    document.addEventListener('auxclick', onAuxClick);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('click', onClick);
      document.removeEventListener('auxclick', onAuxClick);
    };
  }, []);
  return null;
}
