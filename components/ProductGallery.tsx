"use client";

// Adapted from shadcnui-blocks/carousel-01 (21st.dev Default Carousel).
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Icon } from './Icons';
import styles from './ProductDetail.module.css';
import { Button } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const imageTriggers = useRef<(HTMLButtonElement | null)[]>([]);
  const reduceMotion = useReducedMotion();
  const visible = images.filter(image => !failed.includes(image));
  const index = Math.min(selected, Math.max(0, visible.length - 1));
  const source = visible[index];
  useEffect(() => {
    if (!api) return;
    function sync() { setSelected(api!.selectedScrollSnap()); }
    sync();
    api.on('select', sync);
    api.on('reInit', sync);
    return () => { api.off('select', sync); api.off('reInit', sync); };
  }, [api]);
  if (!source) return null;
  function move(direction: number) { api?.scrollTo(Math.max(0, Math.min(index + direction, visible.length - 1))); }
  return <section className={styles.gallery} id="gallery" aria-label={`${name} gallery`}>
    <Carousel setApi={setApi} opts={{ align: 'start', loop: false, duration: reduceMotion ? 0 : 25 }} aria-label={`${name} screenshots`}>
      <div className={styles.galleryStage}>
      <CarouselContent className="ml-0">
        {visible.map((url, position) => <CarouselItem key={url} className="pl-0" aria-label={`Screenshot ${position + 1} of ${visible.length}`} aria-hidden={position !== index}>
          <button ref={element => { imageTriggers.current[position] = element; }} type="button" className={styles.preview} tabIndex={position === index ? 0 : -1} onClick={() => { api?.scrollTo(position); setOpen(true); }} aria-label={`Enlarge ${name} screenshot ${position + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`${name} screenshot ${position + 1} of ${visible.length}`} loading={position ? 'lazy' : 'eager'} draggable={false} onError={() => setFailed(previous => [...previous, url])} />
            <span className={styles.enlarge}><Icon name="external" className="h-3.5 w-3.5" /> Enlarge image</span>
          </button>
        </CarouselItem>)}
      </CarouselContent>
      {visible.length > 1 && <><CarouselPrevious className={styles.galleryPrevious} /><CarouselNext className={styles.galleryNext} /></>}
      </div>
      {visible.length > 1 && <div className={styles.galleryFooter}>
        <span className="sr-only" aria-live="polite" aria-atomic="true">Screenshot {index + 1} of {visible.length}</span>
        <div className={styles.galleryDots} role="group" aria-label="Choose a screenshot">{visible.map((url, position) => <button key={url} type="button" aria-label={`Show screenshot ${position + 1}`} aria-pressed={position === index} onClick={() => api?.scrollTo(position)}><span /></button>)}</div>
      </div>}
    </Carousel>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent onCloseAutoFocus={event => { event.preventDefault(); imageTriggers.current[index]?.focus(); }} className="w-[94vw] max-w-none gap-0 overflow-hidden bg-white p-0 sm:max-w-[1200px]" onKeyDown={event => {
        if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
        if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
      }}>
        <div className="border-b px-5 py-4 pr-12"><DialogTitle className="text-sm">{name}</DialogTitle><DialogDescription className="mt-1 text-xs">Screenshot {index + 1} of {visible.length}</DialogDescription></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="max-h-[72vh] w-full bg-slate-50 object-contain" src={source} alt={`${name} screenshot ${index + 1} of ${visible.length}`} />
        {visible.length > 1 && <div className="flex justify-between border-t p-3"><Button type="button" variant="ghost" disabled={index === 0} onClick={() => move(-1)}><Icon name="chevronLeft" className="h-4 w-4" /> Previous</Button><Button type="button" variant="ghost" disabled={index === visible.length - 1} onClick={() => move(1)}>Next <Icon name="chevronRight" className="h-4 w-4" /></Button></div>}
      </DialogContent>
    </Dialog>
  </section>;
}
