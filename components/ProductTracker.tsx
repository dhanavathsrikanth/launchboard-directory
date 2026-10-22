'use client';
import {useEffect} from 'react';
export function ProductTracker({slug}:{slug:string}){useEffect(()=>{fetch('/api/events',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({slug,kind:'view'}),keepalive:true}).catch(()=>{});},[slug]);return null;}

export function WebsiteClickTracker(){useEffect(()=>{const onClick=(event:MouseEvent)=>{const link=event.target instanceof Element?event.target.closest('a[data-product-slug]'):null;const slug=link?.getAttribute('data-product-slug');if(slug)fetch('/api/events',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({slug,kind:'click'}),keepalive:true}).catch(()=>{});};document.addEventListener('click',onClick);return()=>document.removeEventListener('click',onClick);},[]);return null;}
