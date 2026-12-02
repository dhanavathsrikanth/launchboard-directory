'use client';

import { useState } from 'react';
import styles from './ProductForm.module.css';

export function ProductTags({ name, label, placeholder, values, onChange, maxItems=20, maxLength=100 }: { name: string; label: string; placeholder: string; values: string[]; onChange: (values: string[]) => void;maxItems?:number;maxLength?:number }) {
  const [input, setInput] = useState('');
  function add(value = input) {
    const added = value.split(/[,\n]/).map(item => item.trim().slice(0, maxLength)).filter(Boolean);
    onChange([...new Set([...values, ...added])].slice(0, maxItems)); setInput('');
  }
  return <div className={styles.field}><label htmlFor={name}>{label}</label><input type="hidden" name={name} value={[...values, input.trim().slice(0,maxLength)].filter(Boolean).slice(0,maxItems).join(', ')} />
    <div className={styles.tagInput}>{values.map(value => <span key={value}>{value}<button type="button" aria-label={`Remove ${value} from ${label}`} onClick={() => onChange(values.filter(item => item !== value))}>×</button></span>)}<input id={name} value={input} maxLength={500} placeholder={values.length ? 'Add another…' : placeholder} onChange={event => { if (event.target.value.includes(',')) add(event.target.value); else setInput(event.target.value); }} onBlur={() => { if (input.trim()) add(); }} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (input.trim()) add(); } if (event.key === 'Backspace' && !input) onChange(values.slice(0, -1)); }} onPaste={event => { const text = event.clipboardData.getData('text'); if (/[,\n]/.test(text)) { event.preventDefault(); add(input + text); } }} /></div>
  </div>;
}
