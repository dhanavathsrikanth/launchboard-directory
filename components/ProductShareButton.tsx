'use client';

// Adapted from reuno-ui's Share Button on 21st.dev.
// Adds keyboard/touch disclosure, labelled actions and clipboard feedback.
import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import styles from './ProductDetail.module.css';

function XLogo() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l8.2-9.4L.8 2h6.5l4.5 6.7L18.9 2Zm-1.1 18h1.7L6.4 3.9H4.6L17.8 20Z" /></svg>;
}
function LinkedInLogo() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5.4 8H2v14h3.4V8ZM3.7 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM22 13.8c0-4.2-2.2-6.1-5.1-6.1a4.4 4.4 0 0 0-4 2.2V8H9.5v14h3.4v-7.5c0-2 1-3.2 2.7-3.2 1.6 0 2.5 1.1 2.5 3.2V22H22v-8.2Z" /></svg>;
}

export function ProductShareButton({ url, name, tagline }: { url: string; name: string; tagline: string }) {
  const [open, setOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState(url);
  const [copied, setCopied] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (['localhost', '127.0.0.1'].includes(new URL(url).hostname)) setShareUrl(new URL(new URL(url).pathname, window.location.origin).href);
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => { document.removeEventListener('pointerdown', outside); if (timer.current) clearTimeout(timer.current); };
  }, [url]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success('Product link copied');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2500);
    } catch { toast.error('Could not copy the link. You can copy the page address from your browser.'); }
  }
  const actions = [
    { label: copied ? 'Link copied' : 'Copy product link', icon: copied ? Check : Copy, onClick: copy },
    { label: 'Share on X', icon: XLogo, href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`${name} — ${tagline}`)}` },
    { label: 'Share on LinkedIn', icon: LinkedInLogo, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}` },
  ];
  return <div ref={root} className={styles.share} data-open={open} onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
  }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <Button ref={trigger} type="button" variant="outline" size="lg" className={styles.shareTrigger} aria-label={open ? 'Close sharing options' : 'Share product'} aria-expanded={open} aria-controls="product-share-options" onClick={() => setOpen(value => !value)}>
      {open ? <X /> : <><Share2 /><span>Share</span></>}
    </Button>
    <div id="product-share-options" className={styles.shareOptions} hidden={!open} role="group" aria-label="Share this product">
      {actions.map(({ label, icon: ActionIcon, href, onClick }) => <Tooltip key={href ?? 'copy'}><TooltipTrigger asChild>
        {href ? <Button asChild variant="ghost" size="icon-lg"><a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}><ActionIcon /></a></Button> : <Button type="button" variant="ghost" size="icon-lg" aria-label={label} onClick={onClick}><ActionIcon /></Button>}
      </TooltipTrigger><TooltipContent sideOffset={8}>{label}</TooltipContent></Tooltip>)}
    </div>
    <span className="sr-only" role="status">{copied ? 'Product link copied to clipboard' : ''}</span>
  </div>;
}
