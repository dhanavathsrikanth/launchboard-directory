import type {MetadataRoute} from 'next';
import {SITE} from '@/lib/site';
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:'/',disallow:['/dashboard','/admin','/auth/','/api/auth/']},sitemap:SITE.indexable?SITE.url+'/sitemap.xml':undefined,host:SITE.url};}
