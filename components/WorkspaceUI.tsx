import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Bell, Bot, Box, ChartNoAxesCombined, Check, CircleHelp, Clock3, Compass, Cpu, FileText, Flame, Globe, Layers3, Mail, MousePointer2, Rocket, Settings2, Sparkles, Trophy, UserRound, Webhook } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { PageBreadcrumbs } from './PageBreadcrumbs';
export { LinkRow } from './DirectoryUI';

const icons: Record<string, typeof Rocket> = {'My products':Box,Analytics:ChartNoAxesCombined,'Daily streaks':Flame,'Maker profile':UserRound,Settings:Settings2,Notifications:Bell,'Directory submissions':Globe};
export function PageHeading({title,description,action}:{title:string;description?:string;action?:ReactNode}) {
 const Icon=icons[title]??Layers3;
 return <header className="ws-heading"><PageBreadcrumbs title={title}/><div className="ws-heading-row"><div><span className="ws-eyebrow"><Icon size={14} aria-hidden="true"/> Your workspace</span><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action&&<div className="ws-heading-action">{action}</div>}</div></header>;
}
const sectionIcons:Record<string,typeof Rocket>={'Listing status guide':CircleHelp,'Email preferences':Bell,'Developer webhooks':Webhook,'Weekly ROI digest preview':Mail,Account:UserRound,Session:Settings2,'Your data':FileText,'Your requests':Clock3,'Managed campaign deliverables':Check,'DIY submission tracker':Globe,'Request a distribution plan':Globe,'Discovery and website visits':ChartNoAxesCombined,'Traffic by surface & attribution':MousePointer2,'AI & agent discovery':Bot,'Product performance':Box,'Today’s goal':Flame,'Your last 28 days':Clock3,Milestones:Trophy,'How streaks work':CircleHelp,'Quick access':Compass,'Keep your launch moving':Rocket};
export function Section({title,children,id}:{title:string;children:ReactNode;id?:string}) {
 const Icon=sectionIcons[title]??Layers3;
 return <Card className="ws-section" id={id}><div className="ws-section-heading"><Icon size={16} aria-hidden="true"/><h2>{title}</h2></div>{children}</Card>;
}
const statIcons:Record<string,typeof Rocket>={'Live products':Globe,'In review':Clock3,Drafts:FileText,'Current streak':Flame,'Personal best':Trophy,Today:Check,Milestones:Trophy,'Product views':ChartNoAxesCombined,'Website clicks':MousePointer2,'Attributed clicks':MousePointer2,'Badge referrals':Globe,'Compare views':Layers3,'Top surface':ArrowUpRight,'Click-through rate':ArrowUpRight,'Total products':Box,'Total requests':Layers3,'Unread updates':Bell,'All notifications':Bell,'AI & agent fetches':Bot,'Live AI retrievals':Sparkles,'MCP & API reads':Cpu,'Avg. AI readiness':Check};
export function StatGrid({stats}:{stats:{label:string;value:string|number}[]}) {
 return <dl className="ws-stats">{stats.map(s=>{const Icon=statIcons[s.label]??Layers3;return <Card key={s.label} className="ws-stat"><dt><span>{s.label}</span><Icon size={15} aria-hidden="true"/></dt><dd>{s.value}</dd></Card>;})}</dl>;
}

// Adapted from serafimcloud's Empty State on 21st.dev:
// https://21st.dev/@serafimcloud/components/empty-state
// Keeps its three-card motif, with contextual icons, semantic links and reduced motion.
export function EmptyState({title,description,href,label}:{title:string;description?:string;href?:string;label?:string}) {
 const Icon=/caught|notif/i.test(title)?Bell:/request/i.test(title)?Globe:/match/i.test(title)?Compass:Rocket;
 return <div className="ws-empty"><div className="ws-empty-art" aria-hidden="true"><span><FileText size={21}/></span><span><Icon size={25}/></span><span><Check size={21}/></span></div><h2>{title}</h2>{description&&<p>{description}</p>}{href&&<Button asChild><Link href={href}>{label??'Explore products'}<ArrowRight size={15}/></Link></Button>}</div>;
}
export function WorkspaceBadge({status,label}:{status:string;label:string}){return <Badge variant="outline" className={'ws-status ws-status-'+status}><span aria-hidden="true"/>{label}</Badge>;}
export function WorkspaceQuickIcon({kind}:{kind:string}){const Icon=kind==='grid'?Box:kind==='chart'?ChartNoAxesCombined:kind==='streak'?Flame:kind==='user'?UserRound:kind==='settings'?Settings2:kind==='bell'?Bell:Globe;return <span className="ws-quick-icon"><Icon size={18} aria-hidden="true"/></span>;}
