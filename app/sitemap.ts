import type {MetadataRoute} from 'next';
import {discoveryEntries} from '@/lib/discovery';
import {absoluteUrl} from '@/lib/seo';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const entries=await discoveryEntries();return entries.map(entry=>({url:absoluteUrl(entry.path),...(entry.modified?{lastModified:entry.modified}:{})}));}
