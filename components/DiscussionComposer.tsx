'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { AtSign, ImagePlus, X, Bold, Italic, Code, Quote } from 'lucide-react';
import { publishDiscussion } from '@/lib/actions/discussion';
import { prepareScreenshot } from '@/lib/image-editor';
import { activeMention, insertMention, type DiscussionPerson } from '@/lib/discussion-mentions';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import Link from 'next/link';
import styles from './ProductDiscussion.module.css';

type Props = { productId: string; author: string; parentId?: string; replyHandle?: string | null; replyPostId?: string; onPublished: () => Promise<void>; onCancel?: () => void };

export function DiscussionComposer({productId,author,parentId,replyHandle,replyPostId,onPublished,onCancel}: Props) {
  const [body,setBody]=useState(replyHandle ? `@${replyHandle} ` : '');
  const [images,setImages]=useState<{data:string;alt:string}[]>([]);
  const [error,setError]=useState('');
  const [processing,setProcessing]=useState(false);
  const [pending,startTransition]=useTransition();
  const [range,setRange]=useState<ReturnType<typeof activeMention>>(null);
  const [people,setPeople]=useState<DiscussionPerson[]>([]);
  const [searching,setSearching]=useState(false);
  const [searchError,setSearchError]=useState(false);
  const [selected,setSelected]=useState(0);
  const [retry,setRetry]=useState(0);
  const fileInput=useRef<HTMLInputElement>(null);
  const textarea=useRef<HTMLTextAreaElement>(null);
  const dismissed=useRef(false);
  const busy=processing || pending;
  const listId=`people-${parentId ?? 'new'}`;
  const query=range?.query;

  useEffect(()=>{
    if(query===undefined){setPeople([]);setSearching(false);return;}
    const controller=new AbortController();
    setSearching(true);setSearchError(false);setPeople([]);setSelected(0);
    const timer=setTimeout(async()=>{
      try {
        const response=await fetch(`/api/discussion/people?productId=${productId}&q=${encodeURIComponent(query)}`,{signal:controller.signal});
        if(!response.ok)throw new Error();
        const result=await response.json() as {people:DiscussionPerson[]};
        if(!controller.signal.aborted)setPeople(result.people);
      } catch {if(!controller.signal.aborted)setSearchError(true);}
      finally {if(!controller.signal.aborted)setSearching(false);}
    },180);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[query,productId,retry]);

  useEffect(()=>{
    if(parentId){const field=textarea.current;field?.focus();field?.setSelectionRange(field.value.length,field.value.length);}
  },[parentId]);

  function wrapSelection(prefix: string, suffix = prefix) {
    const field = textarea.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const selectedText = body.slice(start, end) || 'text';
    const replacement = `${prefix}${selectedText}${suffix}`;
    if (body.length - (end - start) + replacement.length > 2000) return;
    const next = body.slice(0, start) + replacement + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + prefix.length, start + prefix.length + selectedText.length);
    });
  }

  function choose(person:DiscussionPerson) {
    if(!range)return;
    const next=insertMention(body,range,person.username);
    if(next.body.length>2000){setError('Keep your post under 2,000 characters.');return;}
    setBody(next.body);setRange(null);dismissed.current=true;
    requestAnimationFrame(()=>{textarea.current?.focus();textarea.current?.setSelectionRange(next.caret,next.caret);});
  }

  async function attach(files:File[]) {
    if(busy || !files.length)return;
    setError('');
    if(files.length+images.length>4){setError('Attach up to four images per post.');return;}
    setProcessing(true);
    try {const prepared=await Promise.all(files.map(async file=>({data:await prepareScreenshot(file),alt:''})));setImages(previous=>[...previous,...prepared]);}
    catch(e){setError(e instanceof Error?e.message:'Choose another image.');}
    finally {setProcessing(false);if(fileInput.current)fileInput.current.value='';}
  }

  return <form className={styles.composer} action={form=>{
    if(busy)return;
    form.set('body',body);form.set('images',JSON.stringify(images));setRange(null);
    startTransition(async()=>{
      setError('');
      try {
        const result=await publishDiscussion(form);
        if(result.error){setError(result.error);return;}
        setBody('');setImages([]);await onPublished();
      }catch{setError('Your post could not be published. Your draft is still here; try again.');}
    });
  }} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();void attach(Array.from(event.dataTransfer.files));}}>
    <input type="hidden" name="productId" value={productId}/><input type="hidden" name="parentId" value={parentId ?? ''}/>
    <input type="hidden" name="replyToId" value={replyPostId ?? ''}/>
    <div className={styles.composeHeading}><span className={styles.avatar} aria-hidden="true">{author.slice(0,1).toUpperCase()}</span><strong>{author}</strong>{onCancel&&<button type="button" onClick={onCancel} className={styles.cancel}>Cancel</button>}</div>
    <div className={styles.composeField}>
      {/* Quick formatting toolbar */}
      <div className={styles.formatToolbar}>
        <button type="button" className={styles.formatBtn} title="Bold (**text**)" onClick={() => wrapSelection('**')}>
          <Bold size={13} />
        </button>
        <button type="button" className={styles.formatBtn} title="Italic (*text*)" onClick={() => wrapSelection('*')}>
          <Italic size={13} />
        </button>
        <button type="button" className={styles.formatBtn} title="Code (`code`)" onClick={() => wrapSelection('`')}>
          <Code size={13} />
        </button>
        <button type="button" className={styles.formatBtn} title="Quote (> quote)" onClick={() => wrapSelection('> ', '')}>
          <Quote size={13} />
        </button>
      </div>

      <label className="sr-only" htmlFor={`discussion-${parentId ?? 'new'}`}>{parentId?'Your reply':'Your post'}</label>
      <Textarea ref={textarea} id={`discussion-${parentId ?? 'new'}`} value={body} maxLength={2000} rows={2} role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={Boolean(range)} aria-controls={range?listId:undefined} aria-activedescendant={range&&people[selected]?`${listId}-${selected}`:undefined} placeholder={parentId?'Write a reply…':'Ask a question or share your thoughts with the maker…'} disabled={pending}
        onChange={event=>{dismissed.current=false;setBody(event.target.value);setRange(activeMention(event.target.value,event.target.selectionStart));}}
        onSelect={event=>{if(!dismissed.current)setRange(activeMention(event.currentTarget.value,event.currentTarget.selectionStart));}}
        onBlur={event=>{if(!event.currentTarget.parentElement?.contains(event.relatedTarget))setRange(null);}}
        onKeyDown={event=>{
          if(range && event.key==='Escape'){event.preventDefault();event.stopPropagation();setRange(null);dismissed.current=true;return;}
          if(range && people.length && ['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();setSelected(previous=>(previous+(event.key==='ArrowDown'?1:-1)+people.length)%people.length);return;}
          if(range && !searching && people[selected] && ['Enter','Tab'].includes(event.key)){event.preventDefault();choose(people[selected]);return;}
          if(event.key==='Enter' && (event.ctrlKey||event.metaKey)){event.preventDefault();if(!busy&&(body.trim()||images.length))event.currentTarget.form?.requestSubmit();}
        }} onPaste={event=>{const files=Array.from(event.clipboardData.files);if(files.length){event.preventDefault();void attach(files);}}}/>
      {range&&<div className={styles.mentionPicker}>
        <div className={styles.pickerTitle}>Mention a maker <button type="button" aria-label="Close mention picker" onMouseDown={event=>event.preventDefault()} onClick={()=>{setRange(null);dismissed.current=true;}}><X size={14}/></button></div>
        <div id={listId} role="listbox" aria-label="Maker suggestions" aria-busy={searching}>
          {people.map((person,index)=><button key={person.username} id={`${listId}-${index}`} type="button" role="option" aria-selected={selected===index} onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>setSelected(index)} onClick={()=>choose(person)}><span className={styles.personAvatar}>{person.name.slice(0,1).toUpperCase()}</span><span><strong>{person.name}</strong><small>@{person.username}</small></span></button>)}
        </div>
        {searching?<p role="status">Finding makers…</p>:searchError?<p role="status">Could not load makers. <button type="button" onClick={()=>setRetry(previous=>previous+1)}>Try again</button></p>:!people.length?<p role="status">No public maker matches. Try another handle.<br/><Link href="/dashboard/profile">Set up your public handle</Link></p>:<p className={styles.pickerHint}>↑ ↓ to choose · Enter to mention · Esc to close</p>}
      </div>}
    </div>
    {images.length>0&&<div className={styles.uploads}>{images.map((image,index)=><div key={index}><img src={image.data} alt={image.alt||`Attachment preview ${index+1}`}/><button type="button" aria-label={`Remove image ${index+1}`} disabled={busy} onClick={()=>setImages(previous=>previous.filter((_,position)=>position!==index))}><X size={15}/></button><input aria-label={`Image ${index+1} description`} placeholder="Describe this image (alt text)" maxLength={200} value={image.alt} disabled={busy} onChange={event=>setImages(previous=>previous.map((value,position)=>position===index?{...value,alt:event.target.value}:value))}/></div>)}</div>}
    <div className={styles.composeFooter}>
      <input ref={fileInput} className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" multiple aria-label="Attach discussion images" disabled={busy||images.length>=4} onChange={event=>void attach(Array.from(event.target.files??[]))}/>
      <button type="button" className={styles.attach} disabled={busy||images.length>=4} onClick={()=>fileInput.current?.click()}><ImagePlus size={18}/>{processing?'Preparing…':'Image'}</button>
      <button type="button" className={styles.attach} disabled={busy} aria-label="Mention a maker" onClick={()=>{
        const field=textarea.current;if(!field)return;
        const caret=field.selectionStart;const prefix=body.slice(0,caret);const insert=(prefix&&!/[\s([{]$/.test(prefix)?' ':'')+'@';
        if(body.length+insert.length>2000)return;
        const next=prefix+insert+body.slice(caret);const position=caret+insert.length;
        setBody(next);dismissed.current=false;setRange(activeMention(next,position));
        requestAnimationFrame(()=>{field.focus();field.setSelectionRange(position,position);});
      }}><AtSign size={18}/><span className={styles.mentionButtonText}>Mention</span></button>
      <span className="text-[11px] text-gray-400 font-mono ml-auto">{body.length} / 2,000</span>
      <Button type="submit" className={styles.publish} disabled={busy||(!body.trim()&&!images.length)}>{pending?'Posting…':parentId?'Reply':'Post'}</Button>
    </div>
    <p className={styles.hint}>Format with **bold**, *italic*, `code` · @ to mention a maker · Ctrl / ⌘ + Enter to post</p>
    {error&&<p role="alert" className={styles.error}>{error}</p>}
  </form>;
}
