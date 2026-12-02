'use client';

import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { drawLogo, encodeImage, prepareScreenshot, readImage } from '@/lib/image-editor';
import { LOGO_SIZE, MAX_SCREENSHOTS, safeProductImage } from '@/lib/product-media';
import styles from './ProductForm.module.css';

export function ProductMedia({ logo, onLogoChange, initialScreenshots, disabled, onBusyChange, onScreenshotsChange, suggestedLogo, required=false, compact=false }: {
  logo: string;
  onLogoChange: (value: string) => void;
  initialScreenshots: string[];
  disabled: boolean;
  onBusyChange: (value: boolean) => void;
  onScreenshotsChange?: (count: number) => void;
  suggestedLogo?: string;
  required?:boolean;
  compact?:boolean;
}) {
  const [screenshots, setScreenshots] = useState(() => initialScreenshots.filter(safeProductImage).slice(0, MAX_SCREENSHOTS));
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const [dragging, setDragging] = useState<'logo' | 'screenshots' | null>(null);
  const [cropError, setCropError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const screenshotInput = useRef<HTMLInputElement>(null);
  const lastSuggestion = useRef('');
  const lock = useRef(false);
  const pointer = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);

  useEffect(() => { onBusyChange(working || !!image); }, [working, image, onBusyChange]);
  useEffect(() => { onScreenshotsChange?.(screenshots.length); }, [screenshots.length, onScreenshotsChange]);
  useEffect(() => {
    if (!image) return;
    dialog.current?.showModal();
    return () => { dialog.current?.close(); if (image.src.startsWith('blob:')) URL.revokeObjectURL(image.src); };
  }, [image]);
  useEffect(() => {
    if (!image || !canvas.current) return;
    try { drawLogo(canvas.current, image, zoom, x, y); } catch (error) { setCropError((error as Error).message); }
  }, [image, zoom, x, y]);
  useEffect(() => {
    if (!suggestedLogo || lastSuggestion.current === suggestedLogo) return;
    lastSuggestion.current = suggestedLogo;
    let active = true;
    const candidate = new Image();
    candidate.src = suggestedLogo;
    candidate.decode().then(() => {
      if (active) { setZoom(1); setX(50); setY(50); setCropError(''); setImage(candidate); }
    }).catch(() => { if (active) setMessage('Website image unavailable. Choose a logo from your device.'); });
    return () => { active = false; };
  }, [suggestedLogo]);

  async function selectLogo(files: File[]) {
    if (!files.length || disabled || lock.current) return;
    lock.current = true; setWorking(true); setMessage('');
    try {
      const candidate = await readImage(files[0]);
      setZoom(1); setX(50); setY(50); setCropError(''); setImage(candidate);
    } catch (error) { setMessage((error as Error).message); }
    finally { setWorking(false); lock.current = false; }
  }

  async function addScreenshots(files: File[]) {
    if (!files.length || disabled || lock.current) return;
    const available = MAX_SCREENSHOTS - screenshots.length;
    if (available <= 0) { setMessage('You already have 6 screenshots. Remove one to add another.'); return; }
    lock.current = true; setWorking(true); setMessage('');
    const added: string[] = [];
    const failures: string[] = [];
    for (const file of files.slice(0, available)) {
      try { added.push(await prepareScreenshot(file)); }
      catch (error) { failures.push(`${file.name}: ${(error as Error).message}`); }
    }
    setScreenshots(previous => [...previous, ...added].slice(0, MAX_SCREENSHOTS));
    if (files.length > available) failures.push(`Only ${available} more screenshot${available === 1 ? '' : 's'} could be added. The limit is 6.`);
    setMessage(failures.join(' '));
    setWorking(false); lock.current = false;
  }

  function drop(event: DragEvent, kind: 'logo' | 'screenshots') {
    event.preventDefault(); setDragging(null);
    const files = Array.from(event.dataTransfer.files);
    void (kind === 'logo' ? selectLogo(files) : addScreenshots(files));
  }
  function paste(event: ClipboardEvent, kind: 'logo' | 'screenshots') {
    const files = Array.from(event.clipboardData.files);
    if (files.length) { event.preventDefault(); void (kind === 'logo' ? selectLogo(files) : addScreenshots(files)); }
  }
  function move(index: number, delta: number) {
    setScreenshots(previous => { const next = [...previous]; [next[index], next[index + delta]] = [next[index + delta], next[index]]; return next; });
  }
  function confirmCrop() {
    if (!canvas.current) return;
    try { onLogoChange(encodeImage(canvas.current)); setImage(null); setMessage(''); }
    catch (error) { setCropError((error as Error).message); }
  }

  return <>
    <input type="hidden" name="logoUrl" value={logo} />
    <input type="hidden" name="screenshotImages" value={JSON.stringify(screenshots)} />
    <div className={styles.field}>
      <div className={styles.labelRow}><label htmlFor="logo-upload">{compact?'Product Logo':'Product logo'}{required&&' *'}</label>{!compact&&<span>{LOGO_SIZE} × {LOGO_SIZE} px</span>}</div>
      {(!compact||logo)&&<div className={styles.logoUpload}>
        <div className={styles.logo}>{logo ? <img src={logo} alt="Current product logo" width={52} height={52} /> : <span aria-hidden="true">+</span>}</div>
        <div className={styles.uploadActions}><button type="button" className={styles.secondary} disabled={disabled || working} onClick={() => logoInput.current?.click()}>{logo ? 'Change logo' : 'Choose logo'}</button>{logo && <button type="button" className={styles.textButton} disabled={disabled || working} onClick={() => onLogoChange('')}>Remove logo</button>}<p className={styles.help}>Crop and confirm before adding it to your listing.</p></div>
      </div>}
      <div className={styles.dropzone} data-dragging={dragging === 'logo'} tabIndex={disabled || working ? -1 : 0} role="button" aria-label="Drop, paste or choose a logo" aria-disabled={disabled || working} onClick={() => !disabled && !working && logoInput.current?.click()} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!disabled && !working) logoInput.current?.click(); } }} onDragOver={event => { event.preventDefault(); setDragging('logo'); }} onDragLeave={() => setDragging(null)} onDrop={event => drop(event, 'logo')} onPaste={event => paste(event, 'logo')}>
        {compact?'＋ Upload logo':'Drop a logo here, or paste an image'}<span>{compact?'Square image · drop, paste, or click · large files auto-compressed':'PNG, JPEG or WebP · up to 10 MB · we resize it for you'}</span>
      </div>
      <input ref={logoInput} id="logo-upload" type="file" accept="image/png,image/jpeg,image/webp" className={styles.visuallyHidden} disabled={disabled || working} onChange={event => { void selectLogo(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
    </div>
    <div className={styles.field}>
      <div className={styles.labelRow}><label htmlFor="screenshot-upload">{compact?'Screenshots / Gallery':'Product screenshots'}</label><span>{screenshots.length}/{MAX_SCREENSHOTS}</span></div>
      {!compact&&<p className={styles.help}>Show the product in action. Add several at once; the first image leads your gallery.</p>}
      <div className={styles.dropzone} data-dragging={dragging === 'screenshots'} tabIndex={disabled || working ? -1 : 0} role="button" aria-label="Drop, paste or choose screenshots" aria-disabled={disabled || working} onClick={() => !disabled && !working && screenshotInput.current?.click()} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!disabled && !working) screenshotInput.current?.click(); } }} onDragOver={event => { event.preventDefault(); setDragging('screenshots'); }} onDragLeave={() => setDragging(null)} onDrop={event => drop(event, 'screenshots')} onPaste={event => paste(event, 'screenshots')}>
        <strong>Choose screenshots</strong> or drop / paste images here<span>Up to 6 images · PNG, JPEG or WebP · 10 MB each · optimized automatically</span>
      </div>
      <input ref={screenshotInput} id="screenshot-upload" type="file" multiple accept="image/png,image/jpeg,image/webp" className={styles.visuallyHidden} disabled={disabled || working} onChange={event => { void addScreenshots(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
      <div className={styles.screenshotGrid}>{screenshots.map((src, index) => <figure key={`${index}-${src.slice(-24)}`}><img src={src} alt={`Screenshot ${index + 1}`} /><figcaption><span>{index === 0 ? 'Cover image' : `Image ${index + 1}`}</span><div><button type="button" disabled={disabled || working || index === 0} onClick={() => move(index, -1)} aria-label={`Move screenshot ${index + 1} earlier`}>←</button><button type="button" disabled={disabled || working || index === screenshots.length - 1} onClick={() => move(index, 1)} aria-label={`Move screenshot ${index + 1} later`}>→</button><button type="button" disabled={disabled || working} onClick={() => setScreenshots(previous => previous.filter((_, i) => i !== index))} aria-label={`Remove screenshot ${index + 1}`}>×</button></div></figcaption></figure>)}</div>
    </div>
    {working && <p role="status" className={styles.help}>Preparing your images…</p>}
    {message && <p role="alert" className={styles.fieldError}>{message}</p>}
    <dialog ref={dialog} className={styles.cropDialog} aria-labelledby="crop-title" onCancel={() => setImage(null)} onClose={() => setImage(null)}>
      <h2 id="crop-title">Crop your logo</h2><p>Drag to position, or use the controls. This preview is exactly what will be saved.</p>
      <canvas ref={canvas} width={LOGO_SIZE} height={LOGO_SIZE} className={styles.cropCanvas} aria-label="Square logo crop preview" onPointerDown={event => { pointer.current = { x, y, startX: event.clientX, startY: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event => {
        if (!pointer.current || !image) return;
        const side = Math.min(image.naturalWidth, image.naturalHeight) / zoom;
        const displayScale = event.currentTarget.getBoundingClientRect().width / side;
        const spanX = image.naturalWidth - side, spanY = image.naturalHeight - side;
        if (spanX > 0) setX(Math.max(0, Math.min(100, pointer.current.x - (event.clientX - pointer.current.startX) / displayScale / spanX * 100)));
        if (spanY > 0) setY(Math.max(0, Math.min(100, pointer.current.y - (event.clientY - pointer.current.startY) / displayScale / spanY * 100)));
      }} onPointerUp={() => { pointer.current = null; }} onPointerCancel={() => { pointer.current = null; }} />
      <label className={styles.cropControl}>Zoom <output>{zoom.toFixed(1)}×</output><input aria-label="Zoom" type="range" min="1" max="4" step="0.05" value={zoom} onChange={event => setZoom(Number(event.target.value))} /></label>
      <label className={styles.cropControl}>Horizontal position<input type="range" min="0" max="100" value={x} onChange={event => setX(Number(event.target.value))} /></label>
      <label className={styles.cropControl}>Vertical position<input type="range" min="0" max="100" value={y} onChange={event => setY(Number(event.target.value))} /></label>
      {cropError && <p role="alert" className={styles.fieldError}>{cropError}</p>}
      <div className={styles.cropFooter}><button type="button" className={styles.secondary} onClick={() => { setZoom(1); setX(50); setY(50); }}>Reset</button><button type="button" className={styles.secondary} onClick={() => setImage(null)}>Cancel</button><button type="button" className={styles.primary} onClick={confirmCrop}>Confirm crop</button></div>
    </dialog>
  </>;
}
