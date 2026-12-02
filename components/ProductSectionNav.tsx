"use client";

import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import styles from './ProductDetail.module.css';

// Independently authored pill treatment inspired by the Tabs Subtle catalog preview.
// These remain anchor links: all product sections stay readable and deep-linkable.
export function ProductSectionNav({ screenshots, comments = 0 }: { screenshots: number; comments?: number }) {
  const [active, setActive] = useState(screenshots ? 'gallery' : 'about');
  const [hovered, setHovered] = useState<string | null>(null);
  const layoutId = useId();
  const root = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const sections = [...(screenshots ? [['gallery', 'Screenshots']] : []), ['about', 'Overview'], ['reviews', 'Reviews'], ['comments', 'Discussion']];
  useEffect(() => {
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const ids = [...(screenshots ? ['gallery'] : []), 'about', 'reviews', 'comments'];
        const existing = ids.map(id => document.getElementById(id)).filter((section): section is HTMLElement => Boolean(section));
        const top = (root.current?.getBoundingClientRect().bottom ?? 100) + 32;
        const passed = existing.filter(section => section.getBoundingClientRect().top <= top);
        setActive((passed.at(-1) ?? existing[0])?.id ?? 'about');
      });
    }
    update();
    document.addEventListener('scroll', update, { passive: true, capture: true });
    document.addEventListener('scrollend', update, true);
    const resize = new ResizeObserver(update);
    for (const id of ['gallery', 'about', 'reviews', 'comments']) { const element = document.getElementById(id); if (element) resize.observe(element); }
    window.addEventListener('resize', update);
    window.addEventListener('hashchange', update);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('scroll', update, true); document.removeEventListener('scrollend', update, true); resize.disconnect(); window.removeEventListener('resize', update); window.removeEventListener('hashchange', update); };
  }, [screenshots]);
  return <nav ref={root} className={styles.tabs} aria-label="Product sections" onMouseLeave={() => setHovered(null)}>
    {sections.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined} onMouseEnter={() => setHovered(id)} onFocus={() => setHovered(id)} onBlur={() => setHovered(null)} onClick={() => setActive(id)}>
      {active === id && <motion.span aria-hidden="true" className={styles.tabActive} layoutId={`${layoutId}-active`} transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }} />}
      {hovered === id && active !== id && <motion.span aria-hidden="true" className={styles.tabHover} layoutId={`${layoutId}-hover`} transition={{ duration: reducedMotion ? 0 : 0.15 }} />}
      <span className={styles.tabLabel}>
        {label}
        {id === 'gallery' && <span className={styles.tabCount}>{screenshots}</span>}
        {id === 'comments' && comments > 0 && <span className={styles.tabCount}>{comments}</span>}
      </span>
    </a>)}
  </nav>;
}
